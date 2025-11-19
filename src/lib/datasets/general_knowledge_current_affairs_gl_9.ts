import type { Question } from "@/lib/db";
import { generalKnowledgeCurrentAffairsGL8 } from "@/lib/datasets/general_knowledge_current_affairs_gl_8";

export const generalKnowledgeCurrentAffairsGL9: Question[] = generalKnowledgeCurrentAffairsGL8.map((q) => ({
  ...q,
  glMin: 9,
  glMax: 9,
}));
