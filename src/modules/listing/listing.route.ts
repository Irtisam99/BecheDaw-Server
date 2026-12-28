import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import {
    deleteListing,
    getAllListings,
    setFeatured,
    setListingStatus,
} from "./listing.controller.ts";

export const listingRoutes = Router();

// Admin only
listingRoutes.get("/all", adminOnly, getAllListings);
listingRoutes.patch("/:id/status", adminOnly, setListingStatus);
listingRoutes.patch("/:id/featured", adminOnly, setFeatured);
listingRoutes.delete("/:id", adminOnly, deleteListing);
