// src/features/templates/shared/sections/Custom/ElementBlock.jsx
import { sectionTheme, spacingClass } from "../../utils/sectionStyles";
import ElementRenderer from "./ElementRenderer";

export default function ElementBlock({
    sectionId,
    kind = "heading",
    data = {},
    dataSource = null,
    action = null,
    styles = {},
    layout = {},
    customCss = "",
    background = "white",
    spacing = "compact",
    editor = false,
    storeConfig = null,
    storeSlug = "",
    storeId = "",
    isLoggedIn = false,
    user = null,
    onOpenAuth = null,
    onLogout = null,
    onNavigate = null,
}) {
    const theme = sectionTheme(background);

    return (
        <section
            draggable={editor && Boolean(sectionId)}
            onDragStart={
                editor && sectionId
                    ? (e) => {
                          e.stopPropagation();
                          e.dataTransfer.setData(
                              "application/tandav-component",
                              JSON.stringify({
                                  moveExistingSectionElement: true,
                                  fromSectionId: sectionId,
                              })
                          );
                          e.dataTransfer.effectAllowed = "move";
                      }
                    : undefined
            }
            className={`@container ${theme.wrap}`}
        >
            <div data-layout-node={sectionId} className={`mx-auto max-w-6xl px-6 ${spacingClass(spacing)}`}>
                <ElementRenderer
                    kind={kind}
                    data={data}
                    dataSource={dataSource}
                    action={action}
                    storeConfig={storeConfig}
                    storeSlug={storeSlug}
                    storeId={storeId}
                    isLoggedIn={isLoggedIn}
                    user={user}
                    onOpenAuth={onOpenAuth}
                    onLogout={onLogout}
                    onNavigate={onNavigate}
                    styles={styles}
                    layout={layout}
                    customCss={customCss}
                    theme={theme}
                    editor={editor}
                    styleNodeKey={sectionId}
                />
            </div>
        </section>
    );
}
