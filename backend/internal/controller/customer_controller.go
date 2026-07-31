package controller

import (
    "net/http"
    "strconv"

    "github.com/gin-gonic/gin"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/service"
)

type CustomerController struct {
    service *service.CustomerService
}

func NewCustomerController() *CustomerController {
    return &CustomerController{
        service: service.NewCustomerService(),
    }
}

// CreateCustomer godoc
// @Summary      Create a new customer
// @Description  Add a new customer to the system
// @Tags         Customers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body dto.CreateCustomerRequest true "Customer details"
// @Success      201 {object} map[string]interface{} "Customer created"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /customers [post]
func (c *CustomerController) Create(ctx *gin.Context) {
    var req dto.CreateCustomerRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    customer, err := c.service.Create(req)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusCreated, gin.H{"data": customer})
}

// GetAllCustomers godoc
// @Summary      Get all customers
// @Description  Get a list of all customers with pagination and search
// @Tags         Customers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        search query string false "Search by name, email or phone"
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Items per page" default(10)
// @Success      200 {object} map[string]interface{} "List of customers"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /customers [get]
func (c *CustomerController) GetAll(ctx *gin.Context) {
    query := ctx.Query("search")
    customers, err := c.service.Search(query)
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": customers})
}

func (c *CustomerController) GetByID(ctx *gin.Context) {
    id, err := strconv.ParseUint(ctx.Param("id"), 10, 32)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
        return
    }

    customer, err := c.service.GetByID(uint(id))
    if err != nil {
        ctx.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": customer})
}
// UpdateCustomer godoc
// @Summary      Update customer
// @Description  Update an existing customer
// @Tags         Customers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Customer ID"
// @Param        request body dto.UpdateCustomerRequest true "Customer update details"
// @Success      200 {object} map[string]interface{} "Customer updated"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      404 {object} map[string]interface{} "Customer not found"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /customers/{id} [put]
func (c *CustomerController) Update(ctx *gin.Context) {
    id, err := strconv.ParseUint(ctx.Param("id"), 10, 32)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
        return
    }

    var req dto.UpdateCustomerRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    customer, err := c.service.Update(uint(id), req)
    if err != nil {
        ctx.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": customer})
}
// DeleteCustomer godoc
// @Summary      Delete customer
// @Description  Delete a customer by ID
// @Tags         Customers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Customer ID"
// @Success      200 {object} map[string]interface{} "Customer deleted"
// @Failure      404 {object} map[string]interface{} "Customer not found"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /customers/{id} [delete]
func (c *CustomerController) Delete(ctx *gin.Context) {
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

    ctx.JSON(http.StatusOK, gin.H{"message": "Customer deleted successfully"})
}