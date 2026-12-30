"use client";

import { useState } from "react";
import { Copy, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

/** An invite that was just made, to send in a message. The same for every kind of invite. */
export function InviteLink({ link, text, note }: { link: string; /** Goes in the message with it. */ text: string; /** Who it's for. */ note: string }) {
  const [said, setSaid] = useState("");
  const copy = () => navigator.clipboard.writeText(link).then(() => setSaid("Copied. Paste it into a message."), () => setSaid("Couldn’t copy. Press and hold the link instead."));
  return (
    <div className="space-y-2">
      <p className="select-all break-all rounded-lg border border-line px-3 py-2 text-sm text-text">{link}</p>
      <div className="flex gap-2">
        {typeof navigator.share === "function" && <Button className="flex-1 gap-2" onClick={() => navigator.share({ text, url: link }).catch(() => {})}><Send className="h-4 w-4" aria-hidden="true" />Send</Button>}
        <Button variant="secondary" className="flex-1 gap-2" onClick={copy}><Copy className="h-4 w-4" aria-hidden="true" />Copy</Button>
      </div>
      <p className="text-sm text-text-muted">It works once, for a week. {note}</p>
      {said && <p role="status" className="text-sm text-text">{said}</p>}
    </div>
  );
}
