package com.example.kaushalya.adapters

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.example.kaushalya.databinding.ItemReviewBinding
import com.example.kaushalya.models.ReviewModel
import java.text.SimpleDateFormat
import java.util.*

class ReviewAdapter(private val reviews: List<ReviewModel>) : 
    RecyclerView.Adapter<ReviewAdapter.ReviewViewHolder>() {

    class ReviewViewHolder(val binding: ItemReviewBinding) : RecyclerView.ViewHolder(binding.root)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ReviewViewHolder {
        val binding = ItemReviewBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ReviewViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ReviewViewHolder, position: Int) {
        val review = reviews[position]
        holder.binding.tvReviewerName.text = review.userName
        holder.binding.tvReviewComment.text = review.comment
        holder.binding.ratingBar.rating = review.rating
        
        val sdf = SimpleDateFormat("MMM d, yyyy", Locale.getDefault())
        holder.binding.tvReviewDate.text = sdf.format(Date(review.createdAt))
    }

    override fun getItemCount() = reviews.size
}
