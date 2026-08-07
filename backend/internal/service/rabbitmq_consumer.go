package service

import (
	"encoding/json"
	"log"

	"github.com/malith21/inventory-management/internal/model"
	"github.com/malith21/inventory-management/internal/repository"
	"github.com/malith21/inventory-management/internal/singleton"
)

// SyncMessage represents a message from the Electron app via RabbitMQ
type SyncMessage struct {
	Action string          `json:"action"` // "create", "update", "delete"
	Type   string          `json:"type"`   // "customer", "product", "transaction"
	Data   json.RawMessage `json:"data"`
}

type RabbitMQConsumerService struct {
	customerRepo    *repository.CustomerRepository
	productRepo     *repository.ProductRepository
	transactionRepo *repository.TransactionRepository
}

func NewRabbitMQConsumerService() *RabbitMQConsumerService {
	return &RabbitMQConsumerService{
		customerRepo:    repository.NewCustomerRepository(),
		productRepo:     repository.NewProductRepository(),
		transactionRepo: repository.NewTransactionRepository(),
	}
}

// StartConsumers starts all queue consumers in goroutines
func (s *RabbitMQConsumerService) StartConsumers() {
	go s.consumeCustomers()
	go s.consumeProducts()
	go s.consumeTransactions()
	log.Println("✅ RabbitMQ consumers started for customers, products, transactions")
}

// ==================== CUSTOMER CONSUMER ====================

func (s *RabbitMQConsumerService) consumeCustomers() {
	rabbit := singleton.GetRabbitMQ()

	msgs, err := rabbit.Channel.Consume(
		"inventory.customers",
		"",    // consumer tag
		false, // manual ack for reliability
		false, false, false,
		nil,
	)
	if err != nil {
		log.Printf("❌ Failed to consume customers queue: %v", err)
		return
	}

	log.Println("👂 Listening on queue: inventory.customers")

	for msg := range msgs {
		var syncMsg SyncMessage
		if err := json.Unmarshal(msg.Body, &syncMsg); err != nil {
			log.Printf("❌ Failed to parse customer message: %v", err)
			msg.Nack(false, false)
			continue
		}

		err := s.handleCustomerMessage(syncMsg)
		if err != nil {
			log.Printf("❌ Failed to process customer message: %v", err)
			msg.Nack(false, true) // requeue
		} else {
			msg.Ack(false)
			log.Printf("✅ Customer synced to PostgreSQL: action=%s", syncMsg.Action)
		}
	}
}

func (s *RabbitMQConsumerService) handleCustomerMessage(msg SyncMessage) error {
	switch msg.Action {
	case "create":
		var customer model.Customer
		if err := json.Unmarshal(msg.Data, &customer); err != nil {
			return err
		}
		customer.ID = 0 // reset ID, let PostgreSQL generate
		return s.customerRepo.Create(&customer)

	case "update":
		var customer model.Customer
		if err := json.Unmarshal(msg.Data, &customer); err != nil {
			return err
		}
		return s.customerRepo.Update(&customer)

	case "delete":
		var data struct {
			ID uint `json:"id"`
		}
		if err := json.Unmarshal(msg.Data, &data); err != nil {
			return err
		}
		return s.customerRepo.Delete(data.ID)
	}
	return nil
}

// ==================== PRODUCT CONSUMER ====================

func (s *RabbitMQConsumerService) consumeProducts() {
	rabbit := singleton.GetRabbitMQ()

	msgs, err := rabbit.Channel.Consume(
		"inventory.products",
		"",
		false, false, false, false,
		nil,
	)
	if err != nil {
		log.Printf("❌ Failed to consume products queue: %v", err)
		return
	}

	log.Println("👂 Listening on queue: inventory.products")

	for msg := range msgs {
		var syncMsg SyncMessage
		if err := json.Unmarshal(msg.Body, &syncMsg); err != nil {
			log.Printf("❌ Failed to parse product message: %v", err)
			msg.Nack(false, false)
			continue
		}

		err := s.handleProductMessage(syncMsg)
		if err != nil {
			log.Printf("❌ Failed to process product message: %v", err)
			msg.Nack(false, true)
		} else {
			msg.Ack(false)
			log.Printf("✅ Product synced to PostgreSQL: action=%s", syncMsg.Action)
		}
	}
}

func (s *RabbitMQConsumerService) handleProductMessage(msg SyncMessage) error {
	switch msg.Action {
	case "create":
		var product model.Product
		if err := json.Unmarshal(msg.Data, &product); err != nil {
			return err
		}
		product.ID = 0
		return s.productRepo.Create(&product)

	case "update":
		var product model.Product
		if err := json.Unmarshal(msg.Data, &product); err != nil {
			return err
		}
		return s.productRepo.Update(&product)

	case "delete":
		var data struct {
			ID uint `json:"id"`
		}
		if err := json.Unmarshal(msg.Data, &data); err != nil {
			return err
		}
		return s.productRepo.Delete(data.ID)
	}
	return nil
}

// ==================== TRANSACTION CONSUMER ====================

func (s *RabbitMQConsumerService) consumeTransactions() {
	rabbit := singleton.GetRabbitMQ()

	msgs, err := rabbit.Channel.Consume(
		"inventory.transactions",
		"",
		false, false, false, false,
		nil,
	)
	if err != nil {
		log.Printf("❌ Failed to consume transactions queue: %v", err)
		return
	}

	log.Println("👂 Listening on queue: inventory.transactions")

	for msg := range msgs {
		var syncMsg SyncMessage
		if err := json.Unmarshal(msg.Body, &syncMsg); err != nil {
			log.Printf("❌ Failed to parse transaction message: %v", err)
			msg.Nack(false, false)
			continue
		}

		err := s.handleTransactionMessage(syncMsg)
		if err != nil {
			log.Printf("❌ Failed to process transaction message: %v", err)
			msg.Nack(false, true)
		} else {
			msg.Ack(false)
			log.Printf("✅ Transaction synced to PostgreSQL: action=%s", syncMsg.Action)
		}
	}
}

func (s *RabbitMQConsumerService) handleTransactionMessage(msg SyncMessage) error {
	switch msg.Action {
	case "create":
		var transaction model.StockTransaction
		if err := json.Unmarshal(msg.Data, &transaction); err != nil {
			return err
		}
		transaction.ID = 0
		return s.transactionRepo.Create(&transaction)
	}
	return nil
}
