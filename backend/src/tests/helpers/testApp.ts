import sinon from "sinon";
import { createApp } from "../../app/app";
import { buildCategoryRoute } from "../../modules/service-catalog/presentation/routes/category.routes";
import { CategoryController } from "../../modules/service-catalog/presentation/controller/category.controller";
import { errorHandler } from "../../shared/middlewares/error-handler";

export function createCategoryTestApp(overrides?: {
    getCategories?: sinon.SinonStub;
    addCategory?: sinon.SinonStub;
}) {
    const app = createApp();
    const controller = new CategoryController(
        { execute: overrides?.addCategory ?? sinon.stub() } as never,
        { uploadImage: sinon.stub(), deleteImage: sinon.stub() } as never,
        { execute: sinon.stub() } as never,
        {
            execute:
                overrides?.getCategories ??
                sinon.stub().resolves({ categories: [], total: 0, totalPages: 0 }),
        } as never,
        { execute: sinon.stub() } as never
    );

    app.use("/api/categories", buildCategoryRoute({ category: controller }));
    app.use(errorHandler);
    return app;
}
