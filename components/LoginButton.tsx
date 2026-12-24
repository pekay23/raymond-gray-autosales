"use client";

import { useFormStatus } from "react-dom";

export default function LoginButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="primary-button login-button" type="submit" disabled={pending} aria-busy={pending}>
    {pending ? "Connecting…" : label} <span aria-hidden="true">↗</span>
  </button>;
}
