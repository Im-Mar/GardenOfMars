type Node = {
    type: string;
    value?: string;
    url?: string;
    children?: Node[];
};

function tagLink(
    raw: string
): Node {
    return {
        type: "link",
        url:
            `https://tag/${encodeURIComponent(raw)}`,
        children: [
            {
                type: "text",
                value: raw,
            },
        ],
    };
}

function textNode(
    value: string
): Node {
    return {
        type: "text",
        value,
    };
}

function splitTags(
    value: string
): Node[] {
    const nodes: Node[] = [];
    let textStart = 0;
    let index = 0;

    while (index < value.length) {
        if (value[index] !== "<") {
            index += 1;
            continue;
        }

        const start = index;
        let depth = 0;
        let end = -1;

        index += 1;

        for (
            ;
            index < value.length;
            index += 1
        ) {
            const character = value[index];

            if (character === "(") {
                depth += 1;
                continue;
            }

            if (character === ")") {
                depth = Math.max(
                    0,
                    depth - 1
                );
                continue;
            }

            if (
                character === ">" &&
                depth === 0
            ) {
                // Do not treat >= as the tag closer.
                if (value[index + 1] === "=") {
                    continue;
                }

                end = index;
                break;
            }
        }

        if (end < 0) {
            break;
        }

        const raw = value
            .slice(
                start + 1,
                end
            )
            .trim();

        if (!raw) {
            index = end + 1;
            continue;
        }

        if (start > textStart) {
            nodes.push(
                textNode(
                    value.slice(
                        textStart,
                        start
                    )
                )
            );
        }

        nodes.push(tagLink(raw));

        textStart = end + 1;
        index = end + 1;
    }

    if (textStart < value.length) {
        nodes.push(
            textNode(
                value.slice(textStart)
            )
        );
    }

    return nodes.length > 0
        ? nodes
        : [textNode(value)];
}

function transform(
    node: Node
): void {
    if (!node.children) {
        return;
    }

    const next: Node[] = [];

    for (const child of node.children) {
        if (
            (
                child.type === "text" ||
                child.type === "html"
            ) &&
            child.value?.includes("<") &&
            child.value.includes(">")
        ) {
            next.push(
                ...splitTags(child.value)
            );
            continue;
        }

        transform(child);
        next.push(child);
    }

    node.children = next;
}

export default function remarkTags() {
    return (tree: Node) => {
        transform(tree);
    };
}
