// src/utils/usePublicTemplateSelect.js

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { checkAuthSession, getPostLoginDestination } from "./authRedirect";

/**
 * Coordinates template selection across dashboard and public /templates pages.
 * In public mode, unauthenticated visitors see the login modal and are redirected
 * to the selected template inside /dashboard/templates once signed in.
 */
export function usePublicTemplateSelect(mode = "dashboard") {
    const isPublic = mode === "public";
    const navigate = useNavigate();

    const [authUser, setAuthUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(!isPublic);
    const [modalState, setModalState] = useState({
        open: false,
        template: null,
        redirectTo: "",
    });

    useEffect(() => {
        if (!isPublic) return undefined;

        let active = true;

        const handleLogout = () => {
            if (active) {
                setAuthUser(null);
                setAuthChecked(true);
            }
        };

        window.addEventListener("auth:logout", handleLogout);

        checkAuthSession()
            .then((user) => {
                if (active) {
                    setAuthUser(user);
                    setAuthChecked(true);
                }
            })
            .catch(() => {
                if (active) {
                    setAuthUser(null);
                    setAuthChecked(true);
                }
            });

        return () => {
            active = false;
            window.removeEventListener("auth:logout", handleLogout);
        };
    }, [isPublic]);

    const selectTemplate = useCallback(
        async (template) => {
            const slug = template?.slug || template?._id;
            if (!slug) return;

            const targetPath = `/dashboard/templates/${encodeURIComponent(slug)}/checkout`;

            if (!isPublic) {
                navigate(targetPath);
                return;
            }

            let user = authUser;
            if (!user && !authChecked) {
                user = await checkAuthSession();
                setAuthUser(user);
                setAuthChecked(true);
            }

            if (user) {
                navigate(getPostLoginDestination(user.role, targetPath));
                return;
            }

            setModalState({
                open: true,
                template,
                redirectTo: targetPath,
            });
        },
        [isPublic, authUser, authChecked, navigate]
    );

    const closeModal = useCallback(() => {
        setModalState({ open: false, template: null, redirectTo: "" });
    }, []);

    const handleLoginSuccess = useCallback(
        (user) => {
            setAuthUser(user);
            setAuthChecked(true);
            const destination = getPostLoginDestination(
                user?.role,
                modalState.redirectTo || "/dashboard/templates"
            );
            setModalState({ open: false, template: null, redirectTo: "" });
            navigate(destination);
        },
        [modalState.redirectTo, navigate]
    );

    return {
        authUser,
        selectTemplate,
        loginModalProps: {
            isOpen: modalState.open,
            template: modalState.template,
            redirectTo: modalState.redirectTo,
            onClose: closeModal,
            onLoginSuccess: handleLoginSuccess,
        },
    };
}
