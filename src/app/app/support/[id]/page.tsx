"use client";

import { useParams } from "next/navigation";
import { SupportThreadView } from "@/components/views/support-view";

export default function SupportThreadPage() {
  const { id } = useParams<{ id: string }>();
  return <SupportThreadView id={id} />;
}
