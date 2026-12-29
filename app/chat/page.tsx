"use client";

import Chatbot from "@/components/Chatbot";
import PageHeader from "@/components/PageHeader";

/** 원이 챗봇 — 변압기 상태·알람을 말로 묻고 답을 받습니다. */
export default function ChatPage() {
  return (
    <>
      <PageHeader title="원이 챗봇" breadcrumb="원이 › 원이 챗봇" />
      <Chatbot />
    </>
  );
}
