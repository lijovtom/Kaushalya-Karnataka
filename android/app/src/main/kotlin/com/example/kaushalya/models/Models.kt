package com.example.kaushalya.models

data class UserModel(
    val userId: String = "",
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val role: String = "", // "worker" or "customer"
    val bio: String = "",
    val avatarUrl: String = ""
)

data class ServiceModel(
    val serviceId: String = "",
    val userId: String = "",
    val serviceName: String = "",
    val price: Double = 0.0,
    val category: String = "",
    val description: String = ""
)

data class PortfolioModel(
    val imageId: String = "",
    val userId: String = "",
    val imageUrl: String = "",
    val createdAt: Long = 0
)

data class ReviewModel(
    val reviewId: String = "",
    val workerId: String = "",
    val userId: String = "",
    val userName: String = "",
    val rating: Float = 0f,
    val comment: String = "",
    val createdAt: Long = 0
)

data class BookingModel(
    val bookingId: String = "",
    val customerId: String = "",
    val customerName: String = "",
    val workerId: String = "",
    val workerName: String = "",
    val serviceName: String = "",
    val status: String = "pending", // "pending", "confirmed", "completed", "cancelled"
    val bookingDate: String = "",
    val address: String = "",
    val phone: String = "",
    val createdAt: Long = 0
)
