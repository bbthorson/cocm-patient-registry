/**
 * API routes for clinical notes.
 *
 * POST /api/patients/:patientId/notes — Create a clinical note
 */
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { successResponse, handleApiError } from "@/lib/api-helpers";
import { NotFoundError } from "@/lib/errors";
import { z } from "zod";
import type { NoteType } from "@/generated/prisma/client";

const CreateNoteSchema = z.object({
  episodeId: z.string().min(1),
  noteType: z.enum(["PROGRESS", "PHONE", "SCR", "INITIAL", "DISCHARGE"]),
  content: z.string().min(1, "Note content is required").max(10000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await requirePermission("note:create");
    if (isErrorResponse(session)) return session;

    const { patientId } = await params;
    const body = CreateNoteSchema.parse(await request.json());

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundError("Patient", patientId);

    const note = await prisma.clinicalNote.create({
      data: {
        patientId,
        episodeId: body.episodeId,
        authorId: session.user.id,
        noteType: body.noteType as NoteType,
        content: body.content,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "ClinicalNote",
      entityId: note.id,
    });

    return successResponse(note, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
