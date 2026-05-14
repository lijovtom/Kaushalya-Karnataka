package com.example.kaushalya.activities

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import com.bumptech.glide.Glide
import com.example.kaushalya.adapters.ReviewAdapter
import com.example.kaushalya.adapters.ServiceAdapter
import com.example.kaushalya.databinding.ActivityProfileBinding
import com.example.kaushalya.models.ReviewModel
import com.example.kaushalya.models.ServiceModel
import com.example.kaushalya.models.UserModel
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import java.util.UUID

class ProfileActivity : AppCompatActivity() {

    private lateinit var binding: ActivityProfileBinding
    private lateinit var db: FirebaseFirestore
    private lateinit var auth: FirebaseAuth

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityProfileBinding.inflate(layoutInflater)
        setContentView(binding.root)

        db = FirebaseFirestore.getInstance()
        auth = FirebaseAuth.getInstance()

        val userId = intent.getStringExtra("userId") ?: return
        val currentUserId = auth.currentUser?.uid

        fetchProfile(userId)
        fetchServices(userId)
        fetchReviews(userId)

        // Only show review box and hire button if looking at another worker and signed in
        if (currentUserId != null && currentUserId != userId) {
            db.collection("users").document(currentUserId).get().addOnSuccessListener { doc ->
                val role = doc.getString("role")
                if (role == "customer") {
                    binding.cardAddReview.visibility = android.view.View.VISIBLE
                    binding.btnHireMe.visibility = android.view.View.VISIBLE
                }
            }
        }

        binding.btnHireMe.setOnClickListener {
            val intent = Intent(this, BookingActivity::class.java)
            intent.putExtra("workerId", userId)
            intent.putExtra("workerName", binding.tvProfileName.text.toString())
            startActivity(intent)
        }

        binding.btnSubmitReview.setOnClickListener {
            submitReview(userId)
        }

        binding.ivBack.setOnClickListener { finish() }
    }

    private fun fetchProfile(userId: String) {
        db.collection("users").document(userId).get().addOnSuccessListener { doc ->
            val user = doc.toObject(UserModel::class.java)
            user?.let {
                binding.tvProfileName.text = it.name
                binding.tvBio.text = if (it.bio.isNotEmpty()) it.bio else "This worker hasn't added a bio yet."
                
                Glide.with(this)
                    .load(it.avatarUrl)
                    .circleCrop()
                    .into(binding.ivAvatar)
            }
        }
    }

    private fun fetchServices(userId: String) {
        db.collection("services").whereEqualTo("userId", userId).get().addOnSuccessListener { docs ->
            val servicesList = docs.toObjects(ServiceModel::class.java)
            binding.rvProfileServices.layoutManager = LinearLayoutManager(this)
            binding.rvProfileServices.isNestedScrollingEnabled = false
            binding.rvProfileServices.adapter = ServiceAdapter(servicesList)
        }
    }

    private fun fetchReviews(userId: String) {
        db.collection("reviews").whereEqualTo("workerId", userId).get().addOnSuccessListener { docs ->
            val reviewsList = docs.toObjects(ReviewModel::class.java)
            binding.rvReviews.layoutManager = LinearLayoutManager(this)
            binding.rvReviews.isNestedScrollingEnabled = false
            binding.rvReviews.adapter = ReviewAdapter(reviewsList)
        }
    }

    private fun submitReview(workerId: String) {
        val rating = binding.ratingBarInput.rating
        val comment = binding.etReviewComment.text.toString().trim()
        val currentUserId = auth.currentUser?.uid ?: return

        if (rating == 0f) {
            Toast.makeText(this, "Please select a rating", Toast.LENGTH_SHORT).show()
            return
        }

        db.collection("users").document(currentUserId).get().addOnSuccessListener { userDoc ->
            val userName = userDoc.getString("name") ?: "Anonymous"
            val reviewId = UUID.randomUUID().toString()
            val review = ReviewModel(
                reviewId = reviewId,
                workerId = workerId,
                userId = currentUserId,
                userName = userName,
                rating = rating,
                comment = comment,
                createdAt = System.currentTimeMillis()
            )

            db.collection("reviews").document(reviewId).set(review).addOnSuccessListener {
                Toast.makeText(this, "Review posted!", Toast.LENGTH_SHORT).show()
                binding.ratingBarInput.rating = 0f
                binding.etReviewComment.text.clear()
                fetchReviews(workerId)
            }
        }
    }
}
