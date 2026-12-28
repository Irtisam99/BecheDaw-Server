import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as listingService from "./listing.service.ts";
import {
    featuredSchema,
    listingStatusSchema,
    listListingsSchema,
    myListingsSchema,
    saveListingSchema,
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

// For sellers. "req.user!.id" is always the logged-in seller, so they can
// only reach their own listings, whatever id they type in the address.

export const getMyListings: RequestHandler = async (req, res) => {
    const query = myListingsSchema.parse(req.query);
    res.json(await listingService.getMyListings(req.user!.id, query));
};

export const getMyListing: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    res.json(await listingService.getMyListing(id, req.user!.id));
};

export const createListing: RequestHandler = async (req, res) => {
    const data = saveListingSchema.parse(req.body);
    const listing = await listingService.createListing(req.user!.id, data);
    res.status(201).json(listing);
};

export const updateMyListing: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const data = saveListingSchema.parse(req.body);
    res.json(await listingService.updateMyListing(id, req.user!.id, data));
};

export const deleteMyListing: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    await listingService.deleteMyListing(id, req.user!.id);
    res.json({ message: "Listing deleted" });
};
