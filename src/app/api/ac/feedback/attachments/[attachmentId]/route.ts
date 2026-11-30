import { getCurrentUser } from "@/server/permissions";
import { readSubmittedFeedbackAttachment } from "@/server/services/faculty-attachments";
import { FacultyActionError } from "@/server/services/faculty-errors";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request: Request, context: { params: Promise<{ attachmentId: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return new Response("Sign in to open this feedback attachment.", { status: 401, headers });
    const { attachmentId } = await context.params;
    const attachment = await readSubmittedFeedbackAttachment(user, attachmentId);
    const inline = ["image/png", "image/jpeg", "application/pdf"].includes(attachment.contentType);
    const fileName = encodeURIComponent(attachment.name).replace(/['()*]/g, character => "%" + character.charCodeAt(0).toString(16));
    return new Response(new Uint8Array(attachment.bytes), {
      headers: {
        ...headers,
        "Content-Type": inline ? attachment.contentType : "application/octet-stream",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${fileName}`,
      },
    });
  } catch (error) {
    const known = error instanceof FacultyActionError;
    return new Response(known ? error.message : "The attachment could not be opened. Please try again.", {
      status: known ? error.status : 503,
      headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
