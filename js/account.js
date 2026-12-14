import {auth, db} from './firebase-config.js';
import {signInWithEmailAndPassword, createUserWithEmailAndPassword} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {doc, setDoc} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {protect, preferences} from './common.js';
const page = location.pathname.split('/').pop();
// Login
if (page === 'login.html') {
    document.getElementById('loginForm').onsubmit = async function(e) {
        e.preventDefault();
        let email = document.getElementById('email').value;
        let password = document.getElementById('password').value;
        try {
            await signInWithEmailAndPassword(auth, email, password);
            location.href = 'dashboard.html';
        } catch (e) { alert(e.message); }
    };
}
// Register
if (page === 'register.html') {
    document.getElementById('registerForm').onsubmit = async function(e) {
        e.preventDefault();
        let name = document.getElementById('fullName').value;
        let email = document.getElementById('email').value;
        let password = document.getElementById('password').value;
        let confirm = document.getElementById('confirmPassword').value;
        if (password !== confirm) return alert('Passwords do not match');
        try {
            let result = await createUserWithEmailAndPassword(auth, email, password);
            await setDoc(doc(db, 'users', result.user.uid), {
                fullName: name,
                email: email
            });
            location.href = 'dashboard.html';
        } catch (e) { alert(e.message); }
    };
}
// Profile
if (page === 'profile.html') {
    protect(function(user) {
        document.getElementById('name').textContent =
            preferences.fullName || user.displayName || user.email;
        document.getElementById('email').textContent = user.email;
    });
}
// Settings
if (page === 'settings.html') {
    protect(function(user) {
        let name = document.getElementById('name');
        let days = document.getElementById('days');
        let enabled = document.getElementById('enabled');
        name.value = preferences.fullName || user.displayName || '';
        days.value = preferences.reminderDays || 30;
        enabled.checked = preferences.notificationsEnabled !== false;
        document.getElementById('form').onsubmit = async function(e) {
            e.preventDefault();
            if (!name.value.trim()) return alert('Enter name');
            try {
                await setDoc(doc(db, 'users', user.uid), {
                    fullName: name.value.trim(),
                    reminderDays: Number(days.value),
                    notificationsEnabled: enabled.checked
                }, {merge: true});
                alert('Settings saved');
            } catch (e) { alert(e.message); }
        };
    });
}