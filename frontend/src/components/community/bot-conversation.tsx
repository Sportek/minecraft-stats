"use client";

import "./bot-conversation.css";

import Image from "next/image";
import { type ReactNode, useState } from "react";

import { BRAND_LOGO } from "@/lib/brand";

interface BotCommand {
  name: string;
  icon: string;
  input: string;
  description: string;
  reply: ReactNode;
}

interface BotConversationProps {
  commands: BotCommand[];
  labels: { commands: string; channel: string; example: string };
}

export const BotConversation = ({ commands, labels }: BotConversationProps) => {
  const [selected, setSelected] = useState(commands[0].name);
  const command = commands.find(({ name }) => name === selected) ?? commands[0];

  return (
    <div data-nosnippet>
      <div role="group" aria-label={labels.commands} className="grid grid-cols-4 gap-[3px] rounded-[7px] bg-navy p-[3px]">
        {commands.map(({ name, icon }) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === command.name}
            onClick={() => setSelected(name)}
            className="bot-slot"
          >
            <Image src={`/images/icons/${icon}.webp`} alt="" width={40} height={40} className="size-8 sm:size-10" />
            <span>/{name}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-[9px] bg-(--discord-chat) px-1.5 pb-4 text-[15px] text-(--discord-text) sm:px-5 sm:pb-5 md:min-h-[26rem]">
        <p className="mb-4 border-b border-(--discord-line) py-3.5 font-bold text-(--discord-ink)">
          <span aria-hidden="true" className="mr-2 text-lg text-(--discord-muted)">#</span>
          {labels.channel}
        </p>

        <div className="mb-4 flex gap-3.5">
          <Image
            src="/images/icons/profile.webp"
            alt=""
            width={42}
            height={42}
            className="size-[42px] shrink-0 rounded-full bg-(--discord-avatar) p-1.5"
          />
          <div className="min-w-0">
            <strong className="text-(--discord-ink)">Alex</strong>
            <p className="mt-0.5">
              <code key={command.name} className="bot-typed font-semibold wrap-anywhere text-(--discord-code)">
                {command.input}
              </code>
            </p>
          </div>
        </div>

        <div className="flex gap-3.5">
          <span className="hidden size-[42px] shrink-0 place-items-center rounded-full bg-(--block-on-color) sm:grid">
            <Image src={BRAND_LOGO} alt="" width={28} height={28} unoptimized />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="text-(--discord-ink)">
              Minecraft Stats <span className="ml-1 rounded-[3px] bg-(--discord) px-1.5 py-0.5 text-[11px] text-(--block-on-color)">APP</span>
            </strong>
            <div key={command.name} className="bot-reply mt-2 max-w-[38rem] overflow-hidden rounded-lg bg-(--discord-bg) sm:p-2">
              {command.reply}
            </div>
          </div>
        </div>
      </div>
      <p aria-live="polite" className="mt-2 text-sm text-ink-muted">
        <span className="font-semibold text-ink">{command.description}.</span> {labels.example}
      </p>
    </div>
  );
};
