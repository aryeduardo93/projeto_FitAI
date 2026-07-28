"use client";

import { ArrowDown, ChevronLeft, Dumbbell, Send, Sparkles } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const initialMessage: ChatMessage = {
  id: "fitai-welcome",
  role: "assistant",
  content:
    "Fala! Sou seu personal trainer virtual. Pode me perguntar sobre treinos, exercícios, dicas... tô aqui pra ajudar! 💪",
};

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: isStreaming ? "auto" : "smooth",
      block: "end",
    });
  }, [messages, isStreaming]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();

    if (!content || isStreaming) {
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };
    const assistantMessageId = crypto.randomUUID();
    const conversation = [...messages, userMessage].filter(
      (message) => message.id !== initialMessage.id,
    );

    setMessages((current) => [
      ...current,
      userMessage,
      { id: assistantMessageId, role: "assistant", content: "" },
    ]);
    setInput("");
    setErrorMessage(null);
    setIsStreaming(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: conversation.map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
        }),
      });

      if (!response.ok) {
        const responseBody: unknown = await response.json().catch(() => null);
        throw new Error(getApiError(responseBody));
      }

      if (!response.body) {
        throw new Error("A resposta chegou vazia. Tente novamente.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamBuffer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          streamBuffer += decoder.decode();
          processStreamLines(
            streamBuffer,
            assistantMessageId,
            appendAssistantText,
          );
          break;
        }

        streamBuffer += decoder.decode(value, { stream: true });
        const lastLineBreak = streamBuffer.lastIndexOf("\n");

        if (lastLineBreak < 0) {
          continue;
        }

        processStreamLines(
          streamBuffer.slice(0, lastLineBreak + 1),
          assistantMessageId,
          appendAssistantText,
        );
        streamBuffer = streamBuffer.slice(lastLineBreak + 1);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Não foi possível falar com o FitAI agora.";

      setMessages((current) =>
        current.filter((messageItem) => messageItem.id !== assistantMessageId),
      );
      setErrorMessage(message);
    } finally {
      setIsStreaming(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  function appendAssistantText(messageId: string, text: string) {
    if (!text) {
      return;
    }

    setMessages((current) =>
      current.map((message) =>
        message.id === messageId
          ? { ...message, content: message.content + text }
          : message,
      ),
    );
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="z-20 border-b border-white/10 bg-background/90 px-3 py-3 backdrop-blur-xl sm:px-5">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Voltar para a dashboard"
            nativeButton={false}
            render={<Link href="/dashboard" />}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-950/40">
            <Dumbbell aria-hidden="true" className="size-5 text-white" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-semibold">FitAI Personal</h1>
            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Online
            </p>
          </div>
          <Sparkles
            aria-hidden="true"
            className="ml-auto size-5 text-violet-300"
          />
        </div>
      </header>

      <section
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6"
        aria-label="Conversa com o FitAI"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.map((message, index) => {
            const isLatestEmptyAssistant =
              message.role === "assistant" &&
              !message.content &&
              isStreaming &&
              index === messages.length - 1;

            return (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[86%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[75%] sm:text-[0.95rem]",
                    message.role === "user"
                      ? "rounded-br-md bg-violet-600 text-white"
                      : "rounded-bl-md border border-white/10 bg-card text-foreground",
                  )}
                >
                  {isLatestEmptyAssistant ? (
                    <TypingIndicator />
                  ) : (
                    message.content
                  )}
                </div>
              </div>
            );
          })}

          {errorMessage ? (
            <div className="mx-auto rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200">
              {errorMessage}
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>
      </section>

      <footer className="z-20 border-t border-white/10 bg-background/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:px-5">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-end gap-2"
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            maxLength={4_000}
            disabled={isStreaming}
            placeholder="Pergunte sobre seu treino..."
            aria-label="Mensagem para o FitAI"
            className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border border-white/10 bg-card px-4 py-3 text-sm outline-none transition focus:border-violet-400/50 focus:ring-3 focus:ring-violet-500/15 disabled:opacity-60"
          />
          <Button
            type="submit"
            size="icon"
            className="size-12 shrink-0 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500"
            disabled={!input.trim() || isStreaming}
            aria-label="Enviar mensagem"
          >
            {isStreaming ? (
              <ArrowDown aria-hidden="true" className="animate-bounce" />
            ) : (
              <Send aria-hidden="true" />
            )}
          </Button>
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[0.65rem] text-muted-foreground">
          O FitAI pode cometer erros. Procure orientação profissional quando
          necessário.
        </p>
      </footer>
    </main>
  );
}

function TypingIndicator() {
  return (
    <span
      className="flex items-center gap-2 text-muted-foreground"
      role="status"
      aria-label="FitAI está digitando"
    >
      <span>digitando</span>
      <span className="flex gap-1" aria-hidden="true">
        <span className="size-1.5 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.3s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.15s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-violet-300" />
      </span>
    </span>
  );
}

function getApiError(value: unknown): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }

  return "O FitAI não conseguiu responder agora. Tente novamente.";
}

type ChatStreamEvent =
  | { type: "delta"; delta: string }
  | { type: "error"; message: string };

function processStreamLines(
  value: string,
  messageId: string,
  appendText: (messageId: string, text: string) => void,
): void {
  const lines = value.split("\n").filter(Boolean);

  for (const line of lines) {
    const event = parseStreamEvent(line);

    if (!event) {
      throw new Error("O FitAI enviou uma resposta inválida.");
    }

    if (event.type === "error") {
      throw new Error(event.message);
    }

    appendText(messageId, event.delta);
  }
}

function parseStreamEvent(value: string): ChatStreamEvent | null {
  try {
    const parsed: unknown = JSON.parse(value);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("type" in parsed)
    ) {
      return null;
    }

    if (
      parsed.type === "delta" &&
      "delta" in parsed &&
      typeof parsed.delta === "string"
    ) {
      return { type: "delta", delta: parsed.delta };
    }

    if (
      parsed.type === "error" &&
      "message" in parsed &&
      typeof parsed.message === "string"
    ) {
      return { type: "error", message: parsed.message };
    }

    return null;
  } catch {
    return null;
  }
}
