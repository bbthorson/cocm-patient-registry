/**
 * Serves the auto-generated OpenAPI 3.1 spec as JSON.
 *
 * This endpoint is public (no auth required) so that API documentation
 * tools like Scalar can fetch the spec. The spec itself doesn't contain
 * any sensitive data — it's just the API contract.
 */
import { NextResponse } from "next/server";
import { generateOpenApiSpec } from "@/lib/openapi/registry";

export function GET() {
  const spec = generateOpenApiSpec();
  return NextResponse.json(spec, {
    headers: {
      "Cache-Control": "public, max-age=60",
    },
  });
}
