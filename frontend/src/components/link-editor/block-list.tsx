"use client";

import { PixelArrow } from "@/components/ui/pixel-arrow";
import { KindIcon } from "@/components/link-editor/block-kind";
import { PlatformIcon } from "@/components/link-page/platform-icon";
import { Switch } from "@/components/ui/switch";
import { toPreviewBlock, type DraftBlock } from "@/lib/link-editor";
import { itemName } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkPlatformType } from "@/types/link-page";
import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

interface RowProps {
  block: DraftBlock;
  platforms: LinkPlatformType[];
  hasError: boolean;
  /** The block's form, when it is open. */
  form: React.ReactNode;
  onToggle: () => void;
  onMove: (step: -1 | 1) => void;
  onVisibleChange: (visible: boolean) => void;
}

function BlockRow({ block, platforms, hasError, form, onToggle, onMove, onVisibleChange }: Readonly<RowProps>) {
  const t = useTranslations("LinkEditor");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.key });
  const item = toPreviewBlock(block, platforms).items[0];

  const isSection = block.type === "section";
  const name = block.title || block.server?.name || block.youtube?.name || block.twitch?.name || (item && itemName(item)) || t(`kinds.${block.type}`);
  const kind = block.type === "link" ? item?.url.replace(/^(https:\/\/(www\.)?|mailto:)/, "") : t(`kinds.${block.type}`);
  const detail = block.compact ? `${kind} · ${t("form.displayCompact")}` : kind;

  const moveWithArrows = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    onMove(event.key === "ArrowUp" ? -1 : 1);
  };

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("rounded-lg border bg-tile", hasError ? "border-red-600" : "border-line", isDragging && "relative z-10 shadow-lg")}
    >
      <div className="flex items-center gap-2 px-2.5 py-2">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded text-ink-muted hover:bg-panel"
          aria-label={t("list.move", { name })}
          {...attributes}
          {...listeners}
          onKeyDown={moveWithArrows}
        >
          <GripVertical className="size-[18px]" />
        </button>
        {item?.platform && !isSection ? <PlatformIcon item={item} className="size-[34px]" /> : <KindIcon kind={block.type} />}
        <button type="button" aria-expanded={form !== null} onClick={onToggle} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-left">
          <span className={cn("flex min-w-0 flex-1 flex-col", !block.visible && "opacity-60")}>
            <span className="truncate text-sm font-bold">{name}</span>
            <span className="truncate text-xs text-ink-muted">{block.visible ? detail : t("hidden")}</span>
          </span>
          <PixelArrow name="chevron-down" className={cn("transition-transform", form !== null && "rotate-180")} />
        </button>
        <Switch checked={block.visible} onCheckedChange={onVisibleChange} label={t("list.show", { name })} />
      </div>
      {form && <div className="border-t border-line p-3">{form}</div>}
    </li>
  );
}

export function BlockList({
  blocks,
  platforms,
  errorIndex,
  openKey,
  form,
  onChange,
  onToggle,
}: Readonly<{
  blocks: DraftBlock[];
  platforms: LinkPlatformType[];
  errorIndex: number | null;
  openKey: string | null;
  form: React.ReactNode;
  onChange: (blocks: DraftBlock[]) => void;
  onToggle: (block: DraftBlock) => void;
}>) {
  const t = useTranslations("LinkEditor");
  const [announcement, setAnnouncement] = useState("");
  const sensors = useSensors(useSensor(PointerSensor));

  const reorder = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = blocks.findIndex((block) => block.key === active.id);
    const to = blocks.findIndex((block) => block.key === over.id);
    onChange(arrayMove(blocks, from, to));
  };

  const move = (from: number, step: -1 | 1) => {
    const to = from + step;
    if (to < 0 || to >= blocks.length) return;
    onChange(arrayMove(blocks, from, to));
    setAnnouncement(t("list.moved", { position: to + 1, count: blocks.length }));
  };

  return (
    <DndContext
      id="link-blocks"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={reorder}
      accessibility={{ screenReaderInstructions: { draggable: t("list.moveHint") } }}
    >
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <SortableContext items={blocks.map((block) => block.key)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2">
          {blocks.map((block, index) => (
            <BlockRow
              key={block.key}
              block={block}
              platforms={platforms}
              hasError={index === errorIndex}
              form={block.key === openKey ? form : null}
              onToggle={() => onToggle(block)}
              onMove={(step) => move(index, step)}
              onVisibleChange={(visible) =>
                onChange(blocks.map((other) => (other.key === block.key ? { ...other, visible } : other)))
              }
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
