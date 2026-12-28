// An error with a status code, for mistakes we expect.
// Example: throw new AppError(404, "Category not found");
export class AppError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}
