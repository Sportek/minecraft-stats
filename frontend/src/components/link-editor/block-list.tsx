"use client";

import { KindIcon } from "@/components/link-editor/block-kind";
import { PlatformIcon } from "@/components/link-page/platform-icon";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toPreviewBlock, type DraftBlock } from "@/lib/link-editor";
import { itemName } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkPlatformType } from "@/types/link-page";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface RowProps {
  block: DraftBlock;
  platforms: LinkPlatformType[];
  hasError: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onVisibleChange: (visible: boolean) => void;
}

function BlockRow({ block, platforms, hasError, onEdit, onRemove, onVisibleChange }: Readonly<RowProps>) {
  const t = useTranslations("LinkEditor");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.key });
  const item = toPreviewBlock(block, platforms).items[0];

  const isSection = block.type === "section";
  const name = block.title || block.server?.name || block.youtube?.name || block.twitch?.name || (item && itemName(item)) || t(`kinds.${block.type}`);
  const detail = block.visible ? (block.type === "link" ? item?.url : t(`kinds.${block.type}`)) : t("hidden");

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2.5",
        isSection ? "border-transparent pt-4" : "border-border bg-card",
        hasError && "border-destructive",
        isDragging && "relative z-10 bg-card shadow-lg",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="cursor-grab touch-none text-muted-foreground"
        aria-label={t("list.move", { name })}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-[18px]" />
      </button>
      {!isSection && block.type === "link" && <PlatformIcon item={item} className="size-[34px]" />}
      {!isSection && block.type !== "link" && <KindIcon kind={block.type} />}
      <span className={cn("flex min-w-0 flex-1 flex-col", !block.visible && "opacity-60")}>
        <span className={cn("truncate text-sm font-semibold", isSection && "text-xs uppercase tracking-widest")}>
          {name}
        </span>
        {!isSection && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
      </span>
      {block.compact && (
        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
          {t("form.displayCompact")}
        </span>
      )}
      <Switch checked={block.visible} onCheckedChange={onVisibleChange} label={t("list.show", { name })} />
      <Button type="button" variant="ghost" size="icon" className="size-8" onClick={onEdit} aria-label={t("list.edit", { name })}>
        <Pencil className="size-4" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-8" onClick={onRemove} aria-label={t("list.remove", { name })}>
        <Trash2 className="size-4" />
      </Button>
    </li>
  );
}

export function BlockList({
  blocks,
  platforms,
  errorIndex,
  onChange,
  onEdit,
}: Readonly<{
  blocks: DraftBlock[];
  platforms: LinkPlatformType[];
  errorIndex: number | null;
  onChange: (blocks: DraftBlock[]) => void;
  onEdit: (block: DraftBlock) => void;
}>) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const reorder = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = blocks.findIndex((block) => block.key === active.id);
    const to = blocks.findIndex((block) => block.key === over.id);
    onChange(arrayMove(blocks, from, to));
  };

  return (
    <DndContext id="link-blocks" sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
      <SortableContext items={blocks.map((block) => block.key)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2">
          {blocks.map((block, index) => (
            <BlockRow
              key={block.key}
              block={block}
              platforms={platforms}
              hasError={index === errorIndex}
              onEdit={() => onEdit(block)}
              onRemove={() => onChange(blocks.filter((other) => other.key !== block.key))}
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
