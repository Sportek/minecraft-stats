"use client";

import "./broken-blocks.css";

import { type CSSProperties, type MouseEvent, useState } from "react";

import { PageTitle } from "@/components/content/headings";

const HITS_TO_BREAK = 3;
const PARTICLES = 7;

const FOUR = ["#..#", "#..#", "####", "...#", "...#"];
const ZERO = ["####", "#..#", "#..#", "#..#", "####"];

const DIGITS = [FOUR, ZERO, FOUR].map((rows, digit) =>
  rows.flatMap((row, y) =>
    [...row].flatMap((cell, x) =>
      cell === "#" ? [{ id: `${digit}-${x}-${y}`, x, y, delay: (rows.length - 1 - y) * 2 + x + digit * 4 }] : []
    )
  )
);
const BLOCK_COUNT = DIGITS.flat().length;

const shake = (block: HTMLElement) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  block.animate([{ transform: "translateX(2px)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 90 });
};

interface BrokenBlocksProps {
  title: string;
  description: string;
  allBroken: string;
}

export const BrokenBlocks = ({ title, description, allBroken }: BrokenBlocksProps) => {
  const [hits, setHits] = useState<Record<string, number>>({});
  const broken = Object.values(hits).filter((count) => count >= HITS_TO_BREAK).length;

  const hit = (id: string, event: MouseEvent<HTMLButtonElement>) => {
    shake(event.currentTarget);
    setHits((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
  };

  return (
    <>
      <div aria-hidden="true" className="blocks-404">
        {DIGITS.map((blocks, digit) => (
          <div key={digit} className="blocks-404-digit">
            {blocks.map(({ id, x, y, delay }) => {
              const position = { "--x": x, "--y": y, "--delay": delay } as CSSProperties;
              if ((hits[id] ?? 0) < HITS_TO_BREAK) {
                return (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    data-hits={hits[id] ?? 0}
                    className="blocks-404-block"
                    style={position}
                    onClick={(event) => hit(id, event)}
                  />
                );
              }
              return (
                <span key={id} className="blocks-404-debris" style={position}>
                  {Array.from({ length: PARTICLES }, (_, index) => (
                    <i key={index} style={{ "--i": index } as CSSProperties} />
                  ))}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <PageTitle className="mt-7">{title}</PageTitle>
      <p aria-live="polite" className="mx-auto mt-2 max-w-md text-[17px] text-ink-muted">
        {broken === BLOCK_COUNT ? allBroken : description}
      </p>
    </>
  );
};
