import { expect } from "chai";
import sinon from "sinon";
import type { Request, Response } from "express";
import { CategoryController } from "../../modules/service-catalog/presentation/controller/category.controller";
import { CategoryRepository } from "../../modules/service-catalog/infrastructure/repositories/prismaCategory.repository";

describe("CategoryController unit & Sinon tests", () => {
    afterEach(() => {
        sinon.restore();
    });

    it("should call getCategoriesUseCase with parsed query params and return success response", async () => {
        const mockResult = {
            categories: [
                {
                    id: "cat-1",
                    name: "Plumbing",
                    description: "Pipe and leak repairs",
                    imageUrl: "https://example.com/plumbing.png",
                    isActive: true,
                    createdAt: new Date("2026-01-01T00:00:00Z"),
                },
            ],
            total: 1,
            totalPages: 1,
        };

        const addUseCase = { execute: sinon.stub() };
        const imageUploadService = { uploadImage: sinon.stub(), deleteImage: sinon.stub() };
        const updateUseCase = { execute: sinon.stub() };
        const getUseCase = { execute: sinon.stub().resolves(mockResult) };
        const deleteUseCase = { execute: sinon.stub() };

        const controller = new CategoryController(
            addUseCase as never,
            imageUploadService as never,
            updateUseCase as never,
            getUseCase as never,
            deleteUseCase as never
        );

        const req = {
            query: { page: "2", limit: "5", search: "plumb" },
        } as unknown as Request;

        const jsonStub = sinon.stub();
        const statusStub = sinon.stub().returns({ json: jsonStub });
        const res = { status: statusStub } as unknown as Response;

        await controller.getCategories(req, res);

        expect(getUseCase.execute.calledOnce).to.be.true;
        expect(getUseCase.execute.firstCall.args[0]).to.deep.equal({
            page: 2,
            limit: 5,
            filter: undefined,
            search: "plumb",
        });
        expect(statusStub.calledWith(200)).to.be.true;
        expect(jsonStub.firstCall.args[0]).to.have.property("success", true);
        expect(jsonStub.firstCall.args[0].data).to.deep.equal(mockResult);
    });

    it("should stub CategoryRepository.prototype.findById and verify arguments and mocked return value", async () => {
        const mockedCategory = { id: "cat-1", name: "Electrical" };
        const findByIdStub = sinon.stub(CategoryRepository.prototype, "findById").resolves(mockedCategory as never);

        const repo = new CategoryRepository();
        const row = await repo.findById("cat-1");

        expect(findByIdStub.calledOnce).to.be.true;
        expect(findByIdStub.firstCall.args[0]).to.equal("cat-1");
        expect(row).to.deep.equal(mockedCategory);
    });
});
