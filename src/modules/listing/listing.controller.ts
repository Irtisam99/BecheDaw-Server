import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as listingService from "./listing.service.ts";
import {
    featuredSchema,
    listingStatusSchema,
    listListingsSchema,
} from "./listing.validation.ts";

export const getFeaturedListings: RequestHandler = async (req, res) => {
    res.json(await listingService.getFeaturedListings());
};

export const getAllListings: RequestHandler = async (req, res) => {
    const query = listListingsSchema.parse(req.query);
    res.json(await listingService.getAllListings(query));
};

export const setListingStatus: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { status } = listingStatusSchema.parse(req.body);
    res.json(await listingService.setListingStatus(id, status));
};

export const setFeatured: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { isFeatured } = featuredSchema.parse(req.body);
    res.json(await listingService.setFeatured(id, isFeatured));
};

export const deleteListing: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    await listingService.deleteListing(id);
    res.json({ message: "Listing removed" });
};
