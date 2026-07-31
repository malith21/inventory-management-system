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