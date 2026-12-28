import { Router } from "express";
import { sendMessage } from "./contact.controller.ts";

export const contactRoutes = Router();

// Everyone, also without an account
contactRoutes.post("/", sendMessage);
