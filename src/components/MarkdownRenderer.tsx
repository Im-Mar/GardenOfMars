import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkWeave from "../plugins/remarkWeave";
import remarkTags from "../plugins/remarkTags";

import WeaveLink from "./WeaveLink";
import ArtifactEmbed from "./ArtifactEmbed";
import TagRenderer from "./TagRenderer";

import {
    useArchivist,
} from "../context/ArchivistContext";

const REMARK_PLUGINS = [
    remarkGfm,
    remarkWeave,
    remarkTags,
];


type Props = {
    content: string;

    followThread:
        (
            name: string
        ) => void;

    sourcePath?: string;
};

type WeaveData = {
    target: string;
    display: string;
    section: string;
    embed: boolean;
};

function MarkdownRenderer({
    content,
    followThread,
    sourcePath,
}: Props) {
    const vault =
        useArchivist();

    return (
        <div
            className="markdown-content"
        >
            <ReactMarkdown
                remarkPlugins={
                    REMARK_PLUGINS
                }
                components={{
                    p({
                        children,
                    }) {
                        const childArray =
                            React.Children.toArray(
                                children
                            );

                        if (
                            childArray.length ===
                                1 &&
                            React.isValidElement(
                                childArray[0]
                            ) &&
                            childArray[0].type ===
                                ArtifactEmbed
                        ) {
                            return (
                                <>
                                    {children}
                                </>
                            );
                        }

                        return (
                            <p>
                                {children}
                            </p>
                        );
                    },

                    a({
                        href,
                        children,
                    }) {
                        // ==========================
                        // Tag
                        // ==========================

                        if (
                            href &&
                            href.startsWith(
                                "https://tag/"
                            )
                        ) {
                            const raw =
                                decodeURIComponent(
                                    href.replace(
                                        "https://tag/",
                                        ""
                                    )
                                );

                            return (
                                <TagRenderer
                                    raw={raw}
                                    vault={vault}
                                    followThread={
                                        followThread
                                    }
                                    sourcePath={
                                        sourcePath
                                    }
                                />
                            );
                        }

                        // ==========================
                        // The Weave
                        // ==========================

                        if (
                            href &&
                            href.startsWith(
                                "https://weave/"
                            )
                        ) {
                            const encoded =
                                href.replace(
                                    "https://weave/",
                                    ""
                                );

                            const weave:
                                WeaveData =
                                JSON.parse(
                                    decodeURIComponent(
                                        encoded
                                    )
                                );

                            if (weave.embed) {
                                return (
                                    <ArtifactEmbed
                                        target={
                                            weave.target
                                        }
                                    />
                                );
                            }

                            return (
                                <WeaveLink
                                    text={
                                        weave.display
                                    }
                                    target={
                                        weave.target
                                    }
                                    onOpen={
                                        followThread
                                    }
                                />
                            );
                        }

                        // ==========================
                        // Standard Markdown vault links
                        // ==========================

                        if (
                            href &&
                            href.startsWith(
                                "./"
                            )
                        ) {
                            const decoded =
                                decodeURIComponent(
                                    href
                                );

                            const parts =
                                decoded.split(
                                    "/"
                                );

                            const target =
                                parts[
                                    parts.length -
                                    1
                                ];

                            return (
                                <WeaveLink
                                    text={
                                        children
                                            ?.toString() ??
                                        target
                                    }
                                    target={
                                        target
                                    }
                                    onOpen={
                                        followThread
                                    }
                                />
                            );
                        }

                        // ==========================
                        // Normal web links
                        // ==========================

                        return (
                            <a
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                            >
                                {children}
                            </a>
                        );
                    },
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}

export default React.memo(
    MarkdownRenderer
);
