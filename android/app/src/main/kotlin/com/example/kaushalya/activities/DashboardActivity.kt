package com.example.kaushalya.activities

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import com.example.kaushalya.adapters.BookingAdapter
import com.example.kaushalya.adapters.ServiceAdapter
import com.example.kaushalya.adapters.WorkerAdapter
import com.example.kaushalya.databinding.ActivityDashboardBinding
import com.example.kaushalya.models.BookingModel
import com.example.kaushalya.models.ServiceModel
import com.example.kaushalya.models.UserModel
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore

class DashboardActivity : AppCompatActivity() {

    private lateinit var binding: ActivityDashboardBinding
    private lateinit var auth: FirebaseAuth
    private lateinit var db: FirebaseFirestore
    private var userProfile: UserModel? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityDashboardBinding.inflate(layoutInflater)
        setContentView(binding.root)

        auth = FirebaseAuth.getInstance()
        db = FirebaseFirestore.getInstance()

        fetchUserProfile()

        binding.btnAddService.setOnClickListener {
            startActivity(Intent(this, AddServiceActivity::class.java))
        }

        binding.btnUploadWork.setOnClickListener {
            val intent = Intent(this, ProfileActivity::class.java)
            intent.putExtra("userId", auth.currentUser?.uid)
            startActivity(intent)
        }

        binding.toolbar.setOnMenuItemClickListener { item ->
            if (item.itemId == 101) { // Logout
                auth.signOut()
                startActivity(Intent(this, LoginActivity::class.java))
                finishAffinity()
                true
            } else false
        }
    }

    private fun fetchUserProfile() {
        val userId = auth.currentUser?.uid ?: return
        db.collection("users").document(userId).get().addOnSuccessListener { document ->
            userProfile = document.toObject(UserModel::class.java)
            setupDashboard()
        }
    }

    private fun setupDashboard() {
        val profile = userProfile ?: return
        if (profile.role == "worker") {
            binding.workerLayout.visibility = View.VISIBLE
            binding.customerLayout.visibility = View.GONE
            setupWorkerDashboard()
        } else {
            binding.customerLayout.visibility = View.VISIBLE
            binding.workerLayout.visibility = View.GONE
            setupCustomerDashboard()
        }
    }

    private fun setupWorkerDashboard() {
        val userId = auth.currentUser?.uid ?: return
        // Fetch Service Requests (Bookings)
        db.collection("bookings").whereEqualTo("workerId", userId).get().addOnSuccessListener { docs ->
            val bookings = docs.toObjects(BookingModel::class.java)
            binding.rvWorkerBookings.layoutManager = LinearLayoutManager(this)
            binding.rvWorkerBookings.adapter = BookingAdapter(bookings, true) {
                setupWorkerDashboard() // Refresh on update
            }
        }
    }

    private fun setupCustomerDashboard() {
        val userId = auth.currentUser?.uid ?: return
        
        // Fetch Workers
        db.collection("users").whereEqualTo("role", "worker").get().addOnSuccessListener { docs ->
            val workers = docs.toObjects(UserModel::class.java)
            binding.rvWorkers.layoutManager = LinearLayoutManager(this)
            binding.rvWorkers.adapter = WorkerAdapter(workers) { worker ->
                val intent = Intent(this, ProfileActivity::class.java)
                intent.putExtra("userId", worker.userId)
                startActivity(intent)
            }
        }
        
        // Fetch My Bookings
        db.collection("bookings").whereEqualTo("customerId", userId).get().addOnSuccessListener { docs ->
            val bookings = docs.toObjects(BookingModel::class.java)
            binding.rvCustomerBookings.layoutManager = LinearLayoutManager(this)
            binding.rvCustomerBookings.adapter = BookingAdapter(bookings, false)
        }
    }
}
