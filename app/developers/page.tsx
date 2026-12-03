import { redirect } from "next/navigation";

/** Old URL. The docs live at /api. The proxy also sends a 308. */
export default function Page() {
  redirect("/api");
}
