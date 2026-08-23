import {
    useMemo,
    useState,
} from "react";

import {
    createPortal,
} from "react-dom";

import type {
    SelectionExpression,
    VaultLikeItem,
} from "../../tags/types";

import {
    displayReferenceName,
} from "../../tags/tagVaultResolver";

export type TagSelectionRequest = {
    modifierIndex: number;
    label: string;
    selection: SelectionExpression;
};

type VaultSelectionProps = {
    request: TagSelectionRequest;

    selections:
        Record<
            number,
            string[]
        >;

    toggleSelection: (
        request: TagSelectionRequest,
        option: string
    ) => void;
};


function VaultSelectionOptions({
    request,
    selections,
    toggleSelection,
}: VaultSelectionProps) {

    const [
        query,
        setQuery,
    ] = useState("");


    const selected =
        selections[
            request.modifierIndex
        ] ??
        [];


    const filtered =
        useMemo(
            () => {

                const needle =
                    query
                        .trim()
                        .toLowerCase();


                if (!needle) {

                    return request
                        .selection
                        .options;

                }


                return request
                    .selection
                    .options
                    .filter(
                        option => {

                            const label =
                                request
                                    .selection
                                    .optionLabels?.[
                                        option
                                    ] ??
                                option;


                            return (
                                label
                                    .toLowerCase()
                                    .includes(
                                        needle
                                    ) ||
                                option
                                    .toLowerCase()
                                    .includes(
                                        needle
                                    )
                            );

                        }
                    );

            },
            [
                query,
                request,
            ]
        );


    const visible =
        filtered.slice(
            0,
            250
        );


    return (
        <div
            className="tag-vault-selection"
        >
            <div
                className="tag-vault-selection-source"
            >
                Folder:{" "}
                <code>
                    {
                        request
                            .selection
                            .folder
                    }
                </code>
            </div>

            <input
                className="tag-vault-selection-search"
                type="search"
                value={query}
                onChange={
                    event =>
                        setQuery(
                            event.target.value
                        )
                }
                placeholder="Search available pages..."
            />

            <div
                className="tag-vault-selection-count"
            >
                {
                    filtered.length
                } matching page{
                    filtered.length ===
                    1
                        ? ""
                        : "s"
                }

                {
                    filtered.length >
                        visible.length
                        ? ` — showing first ${visible.length}`
                        : ""
                }

                {
                    selected.length >
                        0
                        ? ` — ${selected.length} selected`
                        : ""
                }
            </div>

            {
                visible.length ===
                    0
                    ? (
                        <div
                            className="tag-vault-selection-empty"
                        >
                            No Markdown pages were found under this folder.
                        </div>
                    )
                    : (
                        <div
                            className="tag-vault-selection-list"
                        >
                            {
                                visible.map(
                                    option => {

                                        const chosen =
                                            selected.includes(
                                                option
                                            );


                                        const label =
                                            request
                                                .selection
                                                .optionLabels?.[
                                                    option
                                                ] ??
                                            option;


                                        return (
                                            <label
                                                key={
                                                    option
                                                }
                                                className="tag-selection-option"
                                            >
                                                <input
                                                    type={
                                                        request
                                                            .selection
                                                            .count ===
                                                        1
                                                            ? "radio"
                                                            : "checkbox"
                                                    }
                                                    checked={
                                                        chosen
                                                    }
                                                    onChange={() =>
                                                        toggleSelection(
                                                            request,
                                                            option
                                                        )
                                                    }
                                                />

                                                <span>
                                                    {
                                                        label
                                                    }
                                                </span>
                                            </label>
                                        );

                                    }
                                )
                            }
                        </div>
                    )
            }
        </div>
    );

}


type Props = {
    open: boolean;
    title: string;
    needsPCS: boolean;
    pcsFiles: VaultLikeItem[];
    selectedPCSPath: string;
    setSelectedPCSPath: (
        value: string
    ) => void;
    selectionRequests:
        TagSelectionRequest[];
    selections:
        Record<number, string[]>;
    setSelections: (
        value:
            Record<number, string[]>
    ) => void;
    error?: string | null;
    busy: boolean;
    onCancel: () => void;
    onConfirm: () => void;
    confirmLabel?: string;
};

export default function TagActionDialog({
    open,
    title,
    needsPCS,
    pcsFiles,
    selectedPCSPath,
    setSelectedPCSPath,
    selectionRequests,
    selections,
    setSelections,
    error,
    busy,
    onCancel,
    onConfirm,
    confirmLabel = "Use",
}: Props) {
    if (
        !open ||
        typeof document ===
            "undefined"
    ) {

        return null;

    }

    function toggleSelection(
        request: TagSelectionRequest,
        option: string
    ) {
        const current =
            selections[
                request.modifierIndex
            ] ?? [];

        if (
            request.selection.count === 1
        ) {
            setSelections({
                ...selections,
                [request.modifierIndex]:
                    [option],
            });
            return;
        }

        if (current.includes(option)) {
            setSelections({
                ...selections,
                [request.modifierIndex]:
                    current.filter(
                        item =>
                            item !== option
                    ),
            });
            return;
        }

        if (
            current.length >=
            request.selection.count
        ) {
            return;
        }

        setSelections({
            ...selections,
            [request.modifierIndex]:
                [
                    ...current,
                    option,
                ],
        });
    }

    function updateTextSelection(
        request: TagSelectionRequest,
        index: number,
        value: string
    ) {
        const current = [
            ...(
                selections[
                    request.modifierIndex
                ] ??
                []
            ),
        ];

        while (
            current.length <
            request.selection.count
        ) {
            current.push("");
        }

        current[
            index
        ] =
            value;

        setSelections({
            ...selections,
            [request.modifierIndex]:
                current,
        });
    }


    return createPortal(

        <div
            className="tag-dialog-backdrop"
            onMouseDown={(event) => {
                if (
                    event.target ===
                    event.currentTarget &&
                    !busy
                ) {
                    onCancel();
                }
            }}
        >
            <div className="tag-dialog">
                <div
                    className="tag-dialog-header"
                >
                    <h3>{title}</h3>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        ✕
                    </button>
                </div>

                {needsPCS && (
                    <label
                        className="tag-dialog-field"
                    >
                        Character

                        <select
                            value={
                                selectedPCSPath
                            }
                            onChange={(event) =>
                                setSelectedPCSPath(
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                Choose character...
                            </option>

                            {pcsFiles.map(
                                file => (
                                    <option
                                        key={
                                            file.path
                                        }
                                        value={
                                            file.path
                                        }
                                    >
                                        {
                                            displayReferenceName(
                                                file.name
                                            )
                                        }
                                    </option>
                                )
                            )}
                        </select>
                    </label>
                )}

                {selectionRequests.map(
                    request => (
                        <fieldset
                            key={
                                request.modifierIndex
                            }
                            className="tag-selection-fieldset"
                        >
                            <legend>
                                {request.label}
                                {
                                    request
                                        .selection
                                        .count > 1
                                        ? ` — choose ${request.selection.count}`
                                        : ""
                                }
                            </legend>

                            {
                                request
                                    .selection
                                    .mode ===
                                    "text"

                                    ? Array.from(
                                        {
                                            length:
                                                request
                                                    .selection
                                                    .count,
                                        },
                                        (
                                            _,
                                            index
                                        ) => (
                                            <label
                                                key={
                                                    index
                                                }
                                                className="tag-selection-text-row"
                                            >
                                                <span>
                                                    {
                                                        request
                                                            .selection
                                                            .prompt
                                                    }
                                                    {
                                                        request
                                                            .selection
                                                            .count >
                                                        1
                                                            ? ` ${index + 1}`
                                                            : ""
                                                    }
                                                </span>

                                                <input
                                                    type="text"
                                                    value={
                                                        (
                                                            selections[
                                                                request
                                                                    .modifierIndex
                                                            ] ??
                                                            []
                                                        )[
                                                            index
                                                        ] ??
                                                        ""
                                                    }
                                                    onChange={
                                                        (
                                                            event
                                                        ) =>
                                                            updateTextSelection(
                                                                request,
                                                                index,
                                                                event
                                                                    .target
                                                                    .value
                                                            )
                                                    }
                                                />
                                            </label>
                                        )
                                    )

                                    : request
                                        .selection
                                        .mode ===
                                        "vault"

                                        ? (
                                            <VaultSelectionOptions
                                                request={
                                                    request
                                                }
                                                selections={
                                                    selections
                                                }
                                                toggleSelection={
                                                    toggleSelection
                                                }
                                            />
                                        )

                                        : request
                                            .selection
                                            .options
                                            .map(
                                                option => {
                                                    const chosen =
                                                        (
                                                            selections[
                                                                request
                                                                    .modifierIndex
                                                            ] ??
                                                            []
                                                        ).includes(
                                                            option
                                                        );

                                                    return (
                                                        <label
                                                            key={
                                                                option
                                                            }
                                                            className="tag-selection-option"
                                                        >
                                                            <input
                                                                type={
                                                                    request
                                                                        .selection
                                                                        .count ===
                                                                    1
                                                                        ? "radio"
                                                                        : "checkbox"
                                                                }
                                                                checked={
                                                                    chosen
                                                                }
                                                                onChange={() =>
                                                                    toggleSelection(
                                                                        request,
                                                                        option
                                                                    )
                                                                }
                                                            />

                                                            {option}
                                                        </label>
                                                    );
                                                }
                                            )
                            }
                        </fieldset>
                    )
                )}

                {error && (
                    <div
                        className="tag-action-error"
                    >
                        {error}
                    </div>
                )}

                <div
                    className="tag-dialog-actions"
                >
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {
                            busy
                                ? "Saving..."
                                : confirmLabel
                        }
                    </button>
                </div>
            </div>
        </div>,

        document.body

    );
}
