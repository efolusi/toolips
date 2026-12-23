"use client";

// The home hero's picture: a Meridian Thread of the real flow. You ask; your AI agent runs two toolips commands,
// shows the PDF it made, and stops at the install for the whole computer, which you ran. The Thread deals the
// messages in one by one, once on load; under reduced motion they show together.
//
// Meridian 2.18.0's Thread writes each message's index as an inline style, which the site's CSP refuses; Message
// drops it, and the stylesheet gives each message its index by its place (src/app/site.css).

import { Bubble, BubbleContent } from "@efolusi/meridian/ai/Bubble.js";
import { Confirmation } from "@efolusi/meridian/ai/Confirmation.js";
import { ToolCall } from "@efolusi/meridian/ai/ToolCall.js";
import { PostCard } from "@efolusi/meridian/marketing/PostCard.js";
import { Thread, ThreadMessage } from "@efolusi/meridian/marketing/Thread.js";
import type { ComponentProps } from "react";

function Message({ style: _style, ...props }: ComponentProps<typeof ThreadMessage>) {
  return <ThreadMessage {...props} />;
}

export type ThreadWords = { label: string; person: string; agent: string; ask: string; confirm: string; confirmBody: string; ran: string };

/** The runs come from the server (src/lib/cli.ts: HERO_CALLS, PDF_SHOW), so the release's schema stays out of the script. */
export type ThreadRuns = { calls: readonly { summary: string; result: string }[]; pdfShow: string; showFooter: string };

export function HeroThread({ words, runs }: { words: ThreadWords; runs: ThreadRuns }) {
  return (
    <Thread label={words.label}>
      <Message from="person" author={words.person}>
        <Bubble align="end">
          <BubbleContent>{words.ask}</BubbleContent>
        </Bubble>
      </Message>
      <Message from="agent" author={words.agent}>
        {runs.calls.map((call) => (
          <ToolCall key={call.summary} name="toolips" summary={call.summary} status="success" icon="terminal" result={call.result} />
        ))}
        <PostCard variant="file" icon="file-text" fileName="out.pdf" text={runs.pdfShow} footer={runs.showFooter} />
      </Message>
      <Message>
        <Confirmation title={words.confirm} description={words.confirmBody} defaultStatus="approved" approvedNote={words.ran} icon="shield-check" />
      </Message>
    </Thread>
  );
}
