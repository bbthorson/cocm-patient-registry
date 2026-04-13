/**
 * API documentation page powered by Scalar.
 *
 * Renders an interactive API reference UI from our auto-generated
 * OpenAPI 3.1 spec. Accessible at /admin/api-docs.
 */
import { ApiReference } from "@scalar/nextjs-api-reference";

export const GET = ApiReference({
  url: "/api/openapi.json",
  pageTitle: "CareFrame API Documentation",
});
