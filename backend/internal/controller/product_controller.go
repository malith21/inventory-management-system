package controller

import (
    "net/http"
    "strconv"

    "github.com/gin-gonic/gin"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/service"
)

type ProductController struct {
    service *service.ProductService
}

func NewProductController() *ProductController {
    return &ProductController{
        service: service.NewProductService(),
    }
}

// CreateProduct godoc
// @Summary      Create a new product
// @Description  Add a new product to the system
// @Tags         Products
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body dto.CreateProductRequest true "Product details"
// @Success      201 {object} map[string]interface{} "Product created"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /products [post]
func (c *ProductController) Create(ctx *gin.Context) {
    var req dto.CreateProductRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    product, err := c.service.Create(req)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusCreated, gin.H{"data": product})
}

// GetAllProducts godoc
// @Summary      Get all products
// @Description  Get a list of all products with pagination and search
// @Tags         Products
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        search query string false "Search by name or category"
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Items per page" default(10)
// @Success      200 {object} map[string]interface{} "List of products"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /products [get]
func (c *ProductController) GetAll(ctx *gin.Context) {
    query := ctx.Query("search")
    products, err := c.service.Search(query)
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": products})
}
// GetProductByID godoc
// @Summary      Get product by ID
// @Description  Get a single product by their ID
// @Tags         Products
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Product ID"
// @Success      200 {object} map[string]interface{} "Product found"
// @Failure      404 {object} map[string]interface{} "Product not found"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /products/{id} [get]
func (c *ProductController) GetByID(ctx *gin.Context) {
    id, err := strconv.ParseUint(ctx.Param("id"), 10, 32)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
        return
    }

    product, err := c.service.GetByID(uint(id))
    if err != nil {
        ctx.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": product})
}
// UpdateProduct godoc
// @Summary      Update product
// @Description  Update an existing product
// @Tags         Products
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Product ID"
// @Param        request body dto.UpdateProductRequest true "Product update details"
// @Success      200 {object} map[string]interface{} "Product updated"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      404 {object} map[string]interface{} "Product not found"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /products/{id} [put]
func (c *ProductController) Update(ctx *gin.Context) {
    id, err := strconv.ParseUint(ctx.Param("id"), 10, 32)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
        return
    }

    var req dto.UpdateProductRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    product, err := c.service.Update(uint(id), req)
    if err != nil {
        ctx.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": product})
}
// DeleteProduct godoc
// @Summary      Delete product
// @Description  Delete a product by ID
// @Tags         Products
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Product ID"
// @Success      200 {object} map[string]interface{} "Product deleted"
// @Failure      404 {object} map[string]interface{} "Product not found"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /products/{id} [delete]
func (c *ProductController) Delete(ctx *gin.Context) {
    id, err := strconv.ParseUint(ctx.Param("id"), 10, 32)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
        return
    }

    err = c.service.Delete(uint(id))
    if err != nil {
        ctx.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"message": "Product deleted successfully"})
}