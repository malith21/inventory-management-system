package controller

import (
    "net/http"

    "github.com/gin-gonic/gin"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/service"
)

type AuthController struct {
    service *service.AuthService
}

func NewAuthController() *AuthController {
    return &AuthController{
        service: service.NewAuthService(),
    }
}

// Register godoc
// @Summary      Register a new user
// @Description  Create a new user account
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        request body dto.RegisterRequest true "User registration details"
// @Success      201 {object} map[string]interface{} "User registered successfully"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      409 {object} map[string]interface{} "User already exists"
// @Router       /auth/register [post]
func (c *AuthController) Register(ctx *gin.Context) {
    var req dto.RegisterRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    user, err := c.service.Register(req)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusCreated, gin.H{
        "message": "User registered successfully",
        "user": gin.H{
            "id":       user.ID,
            "username": user.Username,
            "email":    user.Email,
        },
    })
}

// Login godoc
// @Summary      Login user
// @Description  Authenticate user and get JWT token
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        request body dto.LoginRequest true "User login credentials"
// @Success      200 {object} map[string]interface{} "Login successful with token"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      401 {object} map[string]interface{} "Invalid credentials"
// @Router       /auth/login [post]
func (c *AuthController) Login(ctx *gin.Context) {
    var req dto.LoginRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    token, err := c.service.Login(req)
    if err != nil {
        ctx.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{
        "token":   token,
        "message": "Login successful",
    })
}