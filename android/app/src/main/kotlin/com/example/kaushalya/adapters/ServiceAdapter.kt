package com.example.kaushalya.adapters

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.example.kaushalya.databinding.ItemServiceBinding
import com.example.kaushalya.models.ServiceModel

class ServiceAdapter(private val services: List<ServiceModel>) : 
    RecyclerView.Adapter<ServiceAdapter.ServiceViewHolder>() {

    class ServiceViewHolder(val binding: ItemServiceBinding) : RecyclerView.ViewHolder(binding.root)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ServiceViewHolder {
        val binding = ItemServiceBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ServiceViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ServiceViewHolder, position: Int) {
        val service = services[position]
        holder.binding.tvServiceName.text = service.serviceName
        holder.binding.tvCategory.text = service.category.uppercase()
        holder.binding.tvPrice.text = "₹${service.price.toInt()}"
        holder.binding.tvDescription.text = service.description
    }

    override fun getItemCount() = services.size
}
