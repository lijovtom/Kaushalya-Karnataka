package com.example.kaushalya.adapters

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.example.kaushalya.databinding.ItemBookingBinding
import com.example.kaushalya.models.BookingModel
import com.google.firebase.firestore.FirebaseFirestore
import java.text.SimpleDateFormat
import java.util.*

class BookingAdapter(
    private val bookings: List<BookingModel>,
    private val isWorker: Boolean,
    private val onStatusUpdate: () -> Unit = {}
) : RecyclerView.Adapter<BookingAdapter.BookingViewHolder>() {

    class BookingViewHolder(val binding: ItemBookingBinding) : RecyclerView.ViewHolder(binding.root)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): BookingViewHolder {
        val binding = ItemBookingBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return BookingViewHolder(binding)
    }

    override fun onBindViewHolder(holder: BookingViewHolder, position: Int) {
        val booking = bookings[position]
        val db = FirebaseFirestore.getInstance()
        
        holder.binding.tvOtherPartyName.text = if (isWorker) booking.customerName else booking.workerName
        holder.binding.tvBookingService.text = if (booking.serviceName.isNotEmpty()) booking.serviceName else "General Service"
        holder.binding.tvBookingDate.text = booking.bookingDate
        holder.binding.tvBookingStatus.text = booking.status.uppercase()
        holder.binding.tvBookingAddress.text = booking.address
        holder.binding.tvBookingPhone.text = "Phone: ${booking.phone}"
        
        // Show actions only for worker and if status is appropriate
        if (isWorker && booking.status == "pending") {
            holder.binding.layoutActions.visibility = android.view.View.VISIBLE
            holder.binding.btnAccept.visibility = android.view.View.VISIBLE
            holder.binding.btnComplete.visibility = android.view.View.GONE
        } else if (isWorker && booking.status == "confirmed") {
            holder.binding.layoutActions.visibility = android.view.View.VISIBLE
            holder.binding.btnAccept.visibility = android.view.View.GONE
            holder.binding.btnComplete.visibility = android.view.View.VISIBLE
        } else {
            holder.binding.layoutActions.visibility = android.view.View.GONE
        }

        holder.binding.btnAccept.setOnClickListener {
            db.collection("bookings").document(booking.bookingId)
                .update("status", "confirmed").addOnSuccessListener { onStatusUpdate() }
        }

        holder.binding.btnComplete.setOnClickListener {
            db.collection("bookings").document(booking.bookingId)
                .update("status", "completed").addOnSuccessListener { onStatusUpdate() }
        }
        
        // Color coding for status
        when (booking.status.lowercase()) {
            "pending" -> {
                holder.binding.tvBookingStatus.setTextColor(android.graphics.Color.parseColor("#F57C00"))
                holder.binding.tvBookingStatus.setBackgroundColor(android.graphics.Color.parseColor("#FFF3E0"))
            }
            "confirmed" -> {
                holder.binding.tvBookingStatus.setTextColor(android.graphics.Color.parseColor("#388E3C"))
                holder.binding.tvBookingStatus.setBackgroundColor(android.graphics.Color.parseColor("#E8F5E9"))
            }
            "completed" -> {
                holder.binding.tvBookingStatus.setTextColor(android.graphics.Color.parseColor("#1976D2"))
                holder.binding.tvBookingStatus.setBackgroundColor(android.graphics.Color.parseColor("#E3F2FD"))
            }
        }
    }

    override fun getItemCount() = bookings.size
}
