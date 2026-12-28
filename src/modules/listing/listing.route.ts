import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { sellerOnly } from "../../middleware/sellerOnly.ts";
import {
    createListing,
    deleteListing,
    deleteMyListing,
    getAllListings,
    getFeaturedListings,
    getMyListing,
    getMyListings,
    setFeatured,
    setListingStatus,
    updateMyListing,
} from "./listing.controller.ts";

export const listingRoutes = Router();

// Everyone
listingRoutes.get("/featured", getFeaturedListings);

// Approved sellers, for their own listings
listingRoutes.get("/mine", sellerOnly, getMyListings);
listingRoutes.get("/mine/:id", sellerOnly, getMyListing);
listingRoutes.post("/", sellerOnly, createListing);
listingRoutes.patch("/mine/:id", sellerOnly, updateMyListing);
listingRoutes.delete("/mine/:id", sellerOnly, deleteMyListing);

// Admin only
listingRoutes.get("/all", adminOnly, getAllListings);
listingRoutes.patch("/:id/status", adminOnly, setListingStatus);
listingRoutes.patch("/:id/featured", adminOnly, setFeatured);
listingRoutes.delete("/:id", adminOnly, deleteListing);
