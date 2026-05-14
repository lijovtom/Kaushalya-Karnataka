package com.example.kaushalya.adapters

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.example.kaushalya.databinding.ItemWorkerBinding
import com.example.kaushalya.models.UserModel

class WorkerAdapter(
    private val workers: List<UserModel>,
    private val onItemClick: (UserModel) -> Unit
) : RecyclerView.Adapter<WorkerAdapter.WorkerViewHolder>() {

    class WorkerViewHolder(val binding: ItemWorkerBinding) : RecyclerView.ViewHolder(binding.root)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): WorkerViewHolder {
        val binding = ItemWorkerBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return WorkerViewHolder(binding)
    }

    override fun onBindViewHolder(holder: WorkerViewHolder, position: Int) {
        val worker = workers[position]
        holder.binding.tvWorkerName.text = worker.name
        holder.binding.tvWorkerBio.text = if (worker.bio.isNotEmpty()) worker.bio else "Professional skill worker"
        
        Glide.with(holder.itemView.context)
            .load(worker.avatarUrl)
            .circleCrop()
            .into(holder.binding.ivWorkerAvatar)

        holder.binding.btnViewProfile.setOnClickListener {
            onItemClick(worker)
        }
        
        holder.itemView.setOnClickListener {
            onItemClick(worker)
        }
    }

    override fun getItemCount() = workers.size
}
