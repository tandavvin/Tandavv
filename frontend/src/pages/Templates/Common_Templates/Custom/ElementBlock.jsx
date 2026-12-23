// src/Templates/Common_Templates/Custom/ElementBlock.jsx
import { sectionTheme, spacingClass } from "../../shared/sectionStyles";
import ElementRenderer from "./ElementRenderer";

export default function ElementBlock({
    kind = "heading",
    data = {},
    styles = {},
    layout = {},
    customCss = "",
    background = "white",
    spacing = "compact",
    editor = false,
}) {
    const theme = sectionTheme(background);

    return (
        <section className={`@container ${theme.wrap}`}>
            <div className={`mx-auto max-w-6xl px-6 ${spacingClass(spacing)}`}>
                <ElementRenderer
                    kind={kind}
                    data={data}
                    styles={styles}
                    layout={layout}
                    customCss={customCss}
                    theme={theme}
                    editor={editor}
                />
            </div>
        </section>
    );
}
