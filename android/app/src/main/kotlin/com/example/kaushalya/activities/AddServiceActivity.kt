package com.example.kaushalya.activities

import android.os.Bundle
import android.widget.ArrayAdapter
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.example.kaushalya.databinding.ActivityAddServiceBinding
import com.example.kaushalya.models.ServiceModel
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import java.util.UUID

class AddServiceActivity : AppCompatActivity() {

    private lateinit var binding: ActivityAddServiceBinding
    private lateinit var db: FirebaseFirestore
    private lateinit var auth: FirebaseAuth

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityAddServiceBinding.inflate(layoutInflater)
        setContentView(binding.root)

        db = FirebaseFirestore.getInstance()
        auth = FirebaseAuth.getInstance()

        setupSpinner()

        binding.btnSaveService.setOnClickListener {
            saveService()
        }

        binding.btnBack.setOnClickListener { finish() }
    }

    private fun setupSpinner() {
        val categories = arrayOf("Electrician", "Plumber", "Carpenter", "Painter", "Cleaner", "Mechanic")
        val adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, categories)
        binding.spinnerCategory.adapter = adapter
    }

    private fun saveService() {
        val name = binding.etServiceName.text.toString().trim()
        val priceStr = binding.etPrice.text.toString().trim()
        val category = binding.spinnerCategory.selectedItem.toString()
        val desc = binding.etDescription.text.toString().trim()
        val userId = auth.currentUser?.uid ?: return

        if (name.isEmpty() || priceStr.isEmpty()) {
            Toast.makeText(this, "Please fill required fields", Toast.LENGTH_SHORT).show()
            return
        }

        val serviceId = UUID.randomUUID().toString()
        val service = ServiceModel(
            serviceId = serviceId,
            userId = userId,
            serviceName = name,
            price = priceStr.toDoubleOrNull() ?: 0.0,
            category = category,
            description = desc
        )

        db.collection("services").document(serviceId).set(service).addOnSuccessListener {
            Toast.makeText(this, "Service Listed!", Toast.LENGTH_SHORT).show()
            finish()
        }.addOnFailureListener {
            Toast.makeText(this, "Error: ${it.message}", Toast.LENGTH_SHORT).show()
        }
    }
}
