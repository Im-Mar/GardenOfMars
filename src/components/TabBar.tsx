import type { OpenTab } from "../context/TabContext";
import { useTabs } from "../context/TabContext";

import {
    DndContext,
    closestCenter,
    type DragEndEvent,
} from "@dnd-kit/core";

import {
    SortableContext,
    horizontalListSortingStrategy,
    useSortable,
    arrayMove,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

type Props = {

    tabs: OpenTab[];

    selectedTabId: string | null;

    setSelectedTabId: (
        id: string
    ) => void;

    closeTab: (
        id: string
    ) => void;

};

type TabProps = {

    tab: OpenTab;

    selected: boolean;

    setSelectedTabId: (
        id: string
    ) => void;

    closeTab: (
        id: string
    ) => void;

};

function SortableTab({

    tab,

    selected,

    setSelectedTabId,

    closeTab

}: TabProps) {

    const {

        attributes,

        listeners,

        setNodeRef,

        transform,

        transition,

        isDragging

    } = useSortable({

        id: tab.id

    });

    return (

        <div

            ref={setNodeRef}

            style={{

                transform:
                    CSS.Transform.toString(
                        transform
                    ),

                transition

            }}

            className={

                selected

                    ? "tab active"

                    : "tab"

            }

        >

            <span

                className="tab-drag"

                {...attributes}

                {...listeners}

            >

                ⋮⋮

            </span>

            <div

                className="tab-title"

                onClick={() =>

                    setSelectedTabId(
                        tab.id
                    )

                }

            >

                {tab.name}

            </div>

            <button

                className="tab-close"

                onClick={(event) => {

                    event.stopPropagation();

                    closeTab(
                        tab.id
                    );

                }}

            >

                ×

            </button>

        </div>

    );

}

function TabBar({

    tabs,

    selectedTabId,

    setSelectedTabId,

    closeTab

}: Props) {

    const {

        setTabs

    } = useTabs();

    function handleDragEnd(

        event: DragEndEvent

    ) {

        const {

            active,

            over

        } = event;

        if (

            !over ||

            active.id === over.id

        ) {

            return;

        }

        setTabs(previous => {

            const oldIndex =
                previous.findIndex(

                    tab =>
                        tab.id === active.id

                );

            const newIndex =
                previous.findIndex(

                    tab =>
                        tab.id === over.id

                );

            return arrayMove(

                previous,

                oldIndex,

                newIndex

            );

        });

    }

    return (

        <DndContext

            collisionDetection={
                closestCenter
            }

            onDragEnd={
                handleDragEnd
            }

        >

            <SortableContext

                items={
                    tabs.map(
                        tab => tab.id
                    )
                }

                strategy={
                    horizontalListSortingStrategy
                }

            >

                <div className="tab-bar">

                    {

                        tabs.map(tab => (

                            <SortableTab

                                key={tab.id}

                                tab={tab}

                                selected={
                                    tab.id ===
                                    selectedTabId
                                }

                                setSelectedTabId={
                                    setSelectedTabId
                                }

                                closeTab={
                                    closeTab
                                }

                            />

                        ))

                    }

                </div>

            </SortableContext>

        </DndContext>

    );

}

export default TabBar;