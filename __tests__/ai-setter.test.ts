import { describe, it, expect, vi } from "vitest";
import {
  buildSystemPrompt,
  cleanMessage,
  decideSetterReply,
  parseTranscript,
  toMessages,
  type SetterContext,
} from "@/lib/setter/ai-setter";

const ctx: SetterContext = {
  campaignName: "Replay reel",
  openingQuestion: "What are you building?",
  alreadySent: ["the free resource they asked for (https://example.com/free)"],
  canOfferCall: true,
  canOfferCommunity: false,
  brief: "Community is 99 dollars a month.",
  turnsLeft: 5,
};
const them = (text: string) => ({ role: "them" as const, text });
const fakeApi = (response: unknown) => {
  const parse = vi.fn().mockResolvedValue(response);
  return { api: { messages: { parse } } as never, parse };
};

describe("AI setter helpers", () => {
  it("merges quick successive messages into one turn and drops a leading reply of ours", () => {
    expect(
      toMessages([
        { role: "us", text: "stray" },
        them("a bot"),
        them("for gold"),
        { role: "us", text: "Nice." },
        them("yes"),
      ])
    ).toEqual([
      { role: "user", content: "a bot\nfor gold" },
      { role: "assistant", content: "Nice." },
      { role: "user", content: "yes" },
    ]);
  });

  it("ignores malformed transcript entries", () => {
    expect(parseTranscript([{ role: "x", text: "a" }, null, { role: "them", text: "ok" }])).toEqual([
      { role: "them", text: "ok", id: undefined, action: undefined, at: undefined },
    ]);
    expect(parseTranscript("nope")).toEqual([]);
  });

  it("strips dashes and emojis, and refuses links and return promises", () => {
    expect(cleanMessage("Nice \u2014 is it live yet? \u{1F44A}")).toBe("Nice, is it live yet?");
    expect(cleanMessage("See https://example.com")).toBeNull();
    expect(cleanMessage("Guaranteed to work")).toBeNull();
    expect(cleanMessage("   ")).toBeNull();
    expect(cleanMessage("x".repeat(601))).toBeNull();
  });

  it("only describes the offers that have a button behind them", () => {
    const prompt = buildSystemPrompt(ctx);
    expect(prompt).toContain('"offer_call"');
    expect(prompt).not.toContain('"offer_community"');
    expect(prompt).toContain("Community is 99 dollars a month.");
  });
});

describe("decideSetterReply", () => {
  it("returns the cleaned decision and sends the conversation as alternating turns", async () => {
    const { api, parse } = fakeApi({
      stop_reason: "end_turn",
      parsed_output: { action: "reply", message: "Nice \u2014 is it live?" },
    });
    const decision = await decideSetterReply(ctx, [them("a gold bot")], api);
    expect(decision).toEqual({ action: "reply", message: "Nice, is it live?" });
    const request = parse.mock.calls[0][0];
    expect(request.model).toBe("claude-opus-5-6");
    expect(request.messages).toEqual([{ role: "user", content: "a gold bot" }]);
    expect(request.thinking).toBeUndefined();
  });

  it.each(["refusal", "max_tokens", "schema_enforcement_failed"])(
    "returns nothing on stop_reason %s",
    async (stop_reason) => {
      const { api } = fakeApi({ stop_reason, parsed_output: { action: "reply", message: "hi" } });
      expect(await decideSetterReply(ctx, [them("hello")], api)).toBeNull();
    }
  );

  it("returns nothing for an offer that has no button, an unsafe draft or an API failure", async () => {
    const offer = fakeApi({ stop_reason: "end_turn", parsed_output: { action: "offer_community", message: "Join" } });
    expect(await decideSetterReply(ctx, [them("hello")], offer.api)).toBeNull();
    const link = fakeApi({ stop_reason: "end_turn", parsed_output: { action: "reply", message: "go to www.x.com" } });
    expect(await decideSetterReply(ctx, [them("hello")], link.api)).toBeNull();
    const failing = { messages: { parse: vi.fn().mockRejectedValue(new Error("down")) } } as never;
    expect(await decideSetterReply(ctx, [them("hello")], failing)).toBeNull();
  });

  it("does not call the model when the last message is ours", async () => {
    const { api, parse } = fakeApi({});
    expect(await decideSetterReply(ctx, [them("hi"), { role: "us", text: "hello" }], api)).toBeNull();
    expect(parse).not.toHaveBeenCalled();
  });

  it("passes a handoff and a quiet close through with no message", async () => {
    const handoff = fakeApi({ stop_reason: "end_turn", parsed_output: { action: "handoff", message: "ignored" } });
    expect(await decideSetterReply(ctx, [them("refund me")], handoff.api)).toEqual({ action: "handoff", message: "" });
    const end = fakeApi({ stop_reason: "end_turn", parsed_output: { action: "end", message: " " } });
    expect(await decideSetterReply(ctx, [them("thanks")], end.api)).toEqual({ action: "end", message: "" });
  });
});
