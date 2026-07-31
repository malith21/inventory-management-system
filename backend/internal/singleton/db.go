package singleton

import (
    "fmt"
    "log"
    "sync"

    "gorm.io/driver/postgres"
    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/config"
)

type Database struct {
    DB *gorm.DB
}

var (
    instance *Database
    once     sync.Once
)

func GetDB() *gorm.DB {
    once.Do(func() {
        cfg := config.LoadConfig()
        dsn := fmt.Sprintf(
            "host=%s user=%s password=%s dbname=%s port=%s sslmode=disable",
            cfg.DBHost, cfg.DBUser, cfg.DBPassword, cfg.DBName, cfg.DBPort,
        )

        db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
        if err != nil {
            log.Fatal("Failed to connect to database:", err)
        }

        instance = &Database{DB: db}
        log.Println("Database connection established successfully")
    })

    return instance.DB
}