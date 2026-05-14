package com.example.kaushalya.activities

import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.example.kaushalya.databinding.ActivityBookingBinding
import com.example.kaushalya.models.BookingModel
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import java.util.UUID

class BookingActivity : AppCompatActivity() {

    private lateinit var binding: ActivityBookingBinding
    private lateinit var db: FirebaseFirestore
    private lateinit var auth: FirebaseAuth

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityBookingBinding.inflate(layoutInflater)
        setContentView(binding.root)

        db = FirebaseFirestore.getInstance()
        auth = FirebaseAuth.getInstance()

        val workerId = intent.getStringExtra("workerId") ?: return
        val workerName = intent.getStringExtra("workerName") ?: "the worker"

        binding.tvWorkerInfo.text = "Booking with: $workerName"

        binding.btnConfirmBooking.setOnClickListener {
            val date = binding.etBookingDate.text.toString().trim()
            val phone = binding.etBookingPhone.text.toString().trim()
            val address = binding.etBookingAddress.text.toString().trim()
            val service = binding.etBookingService.text.toString().trim()

            if (date.isEmpty() || phone.isEmpty() || address.isEmpty()) {
                Toast.makeText(this, "Please fill required fields", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            val currentUserId = auth.currentUser?.uid ?: return@setOnClickListener
            
            db.collection("users").document(currentUserId).get().addOnSuccessListener { userDoc ->
                val customerName = userDoc.getString("name") ?: "Customer"
                val bookingId = UUID.randomUUID().toString()
                
                val booking = BookingModel(
                    bookingId = bookingId,
                    customerId = currentUserId,
                    customerName = customerName,
                    workerId = workerId,
                    workerName = workerName,
                    serviceName = service,
                    status = "pending",
                    bookingDate = date,
                    address = address,
                    phone = phone,
                    createdAt = System.currentTimeMillis()
                )

                db.collection("bookings").document(bookingId).set(booking).addOnSuccessListener {
                    Toast.makeText(this, "Booking request sent!", Toast.LENGTH_LONG).show()
                    finish()
                }.addOnFailureListener {
                    Toast.makeText(this, "Error: ${it.message}", Toast.LENGTH_SHORT).show()
                }
            }
        }

        binding.btnCancelBooking.setOnClickListener { finish() }
    }
}
