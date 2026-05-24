import { Router } from "express";

import { auth } from "../../middleware/auth.middleware";
import { authorizeRole } from "../../middleware/role.middleware";

import {
  createIssue,
  deleteIssue,
  getAllIssues,
  getSingleIssue,
  updateIssue,
} from "./issues.controller";

const router = Router();

router.post("/", auth, createIssue);

router.get("/", getAllIssues);

router.get("/:id", getSingleIssue);

router.patch("/:id", auth, updateIssue);

router.delete(
  "/:id",
  auth,
  authorizeRole("maintainer"),
  deleteIssue
);

export default router;