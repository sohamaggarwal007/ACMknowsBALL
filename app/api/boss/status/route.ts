import { apiHandler } from "@/lib/api";

export const GET = apiHandler(async () => {
  return {
    isOver: false,
    winner: null,
  };
});
