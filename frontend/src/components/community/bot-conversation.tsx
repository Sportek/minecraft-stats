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
      <div role="group" aria-label={labels.commands} className="grid grid-cols-4 gap-[3px] rounded-[7px] bg-[#03205c] p-[3px]">
        {commands.map(({ name, icon, description }) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === command.name}
            title={description}
            onClick={() => setSelected(name)}
            className="bot-slot"
          >
            <Image src={`/images/icons/${icon}.webp`} alt="" width={40} height={40} className="size-8 sm:size-10" />
            <span>/{name}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-[9px] bg-[#313338] px-3 pb-5 text-[15px] text-[#dbdee1] sm:px-5 md:min-h-[26rem]">
        <p className="mb-4 border-b border-[#26272b] py-3.5 font-bold text-[#f2f3f5]">
          <span aria-hidden="true" className="mr-2 text-lg text-[#80848e]">#</span>
          {labels.channel}
        </p>

        <div className="mb-4 flex gap-3.5">
          <Image
            src="/images/icons/profile.webp"
            alt=""
            width={42}
            height={42}
            className="size-[42px] shrink-0 rounded-full bg-[#41434a] p-1.5"
          />
          <div className="min-w-0">
            <strong className="text-[#f2f3f5]">Alex</strong>
            <p className="mt-0.5">
              <code key={command.name} className="bot-typed font-semibold wrap-anywhere text-[#c9cdfb]">
                {command.input}
              </code>
            </p>
          </div>
        </div>

        <div className="flex gap-3.5">
          <span className="hidden size-[42px] shrink-0 place-items-center rounded-full bg-white sm:grid">
            <Image src={BRAND_LOGO} alt="" width={28} height={28} unoptimized />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="text-[#f2f3f5]">
              Minecraft Stats <span className="ml-1 rounded-[3px] bg-[#5865f2] px-1.5 py-0.5 text-[11px] text-white">APP</span>
            </strong>
            <div key={command.name} className="bot-reply dark theme-scope mt-2 max-w-[38rem] overflow-hidden rounded-lg">
              {command.reply}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-ink-muted">{labels.example}</p>
    </div>
  );
};
