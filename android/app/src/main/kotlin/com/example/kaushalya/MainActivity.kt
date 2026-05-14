package com.example.kaushalya

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.kaushalya.ui.theme.KaushalyaTheme
import com.example.kaushalya.ui.screens.*
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            KaushalyaTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    AppNavigation()
                }
            }
        }
    }
}

@Composable
fun AppNavigation() {
    val navController = rememberNavController()
    val auth = FirebaseAuth.getInstance()
    val db = FirebaseFirestore.getInstance()
    
    var startDestination by remember { mutableStateOf("loading") }
    
    LaunchedEffect(Unit) {
        val currentUser = auth.currentUser
        if (currentUser == null) {
            startDestination = "login"
        } else {
            db.collection("users").document(currentUser.uid).get()
                .addOnSuccessListener { document ->
                    if (document.exists()) {
                        startDestination = "dashboard"
                    } else {
                        startDestination = "register"
                    }
                }
                .addOnFailureListener {
                    startDestination = "login"
                }
        }
    }

    if (startDestination != "loading") {
        NavHost(navController = navController, startDestination = startDestination) {
            composable("login") {
                LoginScreen(navController)
            }
            composable("register") {
                RegisterScreen(navController)
            }
            composable("dashboard") {
                DashboardScreen(navController)
            }
            composable("profile/{userId}") { backStackEntry ->
                val userId = backStackEntry.arguments?.getString("userId") ?: ""
                ProfileScreen(navController, userId)
            }
            composable("add_service") {
                AddServiceScreen(navController)
            }
            composable("booking/{workerId}/{workerName}") { backStackEntry ->
                val workerId = backStackEntry.arguments?.getString("workerId") ?: ""
                val workerName = backStackEntry.arguments?.getString("workerName") ?: ""
                BookingScreen(navController, workerId, workerName)
            }
            composable("bookings") {
                BookingsScreen(navController)
            }
        }
    }
}
