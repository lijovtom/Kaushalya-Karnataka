package com.example.kaushalya.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController
import coil.compose.AsyncImage
import com.example.kaushalya.models.UserModel
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(navController: NavController, userId: String) {
    var userProfile by remember { mutableStateOf<UserModel?>(null) }
    var isLoading by remember { mutableStateOf(true) }
    var isEditing by remember { mutableStateOf(false) }

    val auth = FirebaseAuth.getInstance()
    val db = FirebaseFirestore.getInstance()
    val currentUserId = auth.currentUser?.uid ?: ""
    val isOwnProfile = userId == currentUserId

    LaunchedEffect(userId) {
        db.collection("users").document(userId).get()
            .addOnSuccessListener { doc ->
                userProfile = doc.toObject(UserModel::class.java)
                isLoading = false
            }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (isOwnProfile) "My Profile" else "Worker Profile") },
                navigationIcon = {
                    IconButton(onClick = { navController.navigateUp() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    if (isOwnProfile && !isEditing) {
                        IconButton(onClick = { isEditing = true }) {
                            Icon(Icons.Default.Edit, contentDescription = "Edit")
                        }
                    }
                }
            )
        }
    ) { padding ->
        if (isLoading) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else if (userProfile != null) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .padding(24.dp)
                    .verticalScroll(rememberScrollState()),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                AsyncImage(
                    model = if (userProfile!!.avatarUrl.isNotEmpty()) userProfile!!.avatarUrl else "https://api.dicebear.com/7.x/avataaars/svg?seed=${userProfile!!.name}",
                    contentDescription = null,
                    modifier = Modifier
                        .size(120.dp)
                        .clip(CircleShape),
                    contentScale = ContentScale.Crop
                )

                Spacer(modifier = Modifier.height(24.dp))

                if (isEditing) {
                    EditProfileForm(userProfile!!, onSave = { updated ->
                        db.collection("users").document(currentUserId).set(updated)
                            .addOnSuccessListener {
                                userProfile = updated
                                isEditing = false
                            }
                    }, onCancel = { isEditing = false })
                } else {
                    ProfileDetails(userProfile!!)
                    
                    if (!isOwnProfile) {
                        Spacer(modifier = Modifier.height(32.dp))
                        Button(
                            onClick = { 
                                navController.navigate("booking/${userProfile!!.userId}/${userProfile!!.name}") 
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Book Service Now")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ProfileDetails(user: UserModel) {
    Text(
        text = user.name,
        fontSize = 24.sp,
        fontWeight = FontWeight.Bold
    )
    Text(
        text = user.role.replaceFirstChar { it.uppercase() },
        color = MaterialTheme.colorScheme.primary,
        fontWeight = FontWeight.Medium
    )

    Spacer(modifier = Modifier.height(24.dp))

    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp)) {
            InfoRow(Icons.Default.Email, "Email", user.email)
            Divider(modifier = Modifier.padding(vertical = 12.dp))
            InfoRow(Icons.Default.Phone, "Phone", user.phone)
            Divider(modifier = Modifier.padding(vertical = 12.dp))
            InfoRow(Icons.Default.Info, "Bio", user.bio)
        }
    }
}

@Composable
fun InfoRow(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, value: String) {
    Row(verticalAlignment = Alignment.Top) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
        Spacer(modifier = Modifier.width(16.dp))
        Column {
            Text(text = label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(text = value, fontSize = 16.sp)
        }
    }
}

@Composable
fun EditProfileForm(user: UserModel, onSave: (UserModel) -> Unit, onCancel: () -> Unit) {
    var name by remember { mutableStateOf(user.name) }
    var phone by remember { mutableStateOf(user.phone) }
    var bio by remember { mutableStateOf(user.bio) }

    OutlinedTextField(
        value = name,
        onValueChange = { name = it },
        label = { Text("Name") },
        modifier = Modifier.fillMaxWidth()
    )
    Spacer(modifier = Modifier.height(16.dp))
    OutlinedTextField(
        value = phone,
        onValueChange = { phone = it },
        label = { Text("Phone") },
        modifier = Modifier.fillMaxWidth()
    )
    Spacer(modifier = Modifier.height(16.dp))
    OutlinedTextField(
        value = bio,
        onValueChange = { bio = it },
        label = { Text("Bio") },
        modifier = Modifier.fillMaxWidth(),
        minLines = 3
    )

    Spacer(modifier = Modifier.height(24.dp))

    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        OutlinedButton(onClick = onCancel, modifier = Modifier.weight(1.0f)) {
            Text("Cancel")
        }
        Button(onClick = {
            onSave(user.copy(name = name, phone = phone, bio = bio))
        }, modifier = Modifier.weight(1.0f)) {
            Text("Save")
        }
    }
}
