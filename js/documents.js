import {db} from './firebase-config.js';
import {collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {protect, load, status, row, button, preferences} from './common.js';
const page = location.pathname.split('/').pop();
// DOCUMENTS
if (page === 'documents.html') {
    let records = [], uid, editId = '';
    let form = document.getElementById('form');
    let name = document.getElementById('name');
    let category = document.getElementById('category');
    let issue = document.getElementById('issue');
    let expiry = document.getElementById('expiry');
    let notes = document.getElementById('notes');
    let reminder = document.getElementById('reminder');
    let rows = document.getElementById('rows');
    let search = document.getElementById('search');
    let filter = document.getElementById('filter');
    // Open and close form
    document.getElementById('add').onclick = function() {
        form.reset();
        editId = '';
        document.getElementById('formTitle').textContent = 'Add document';
        form.hidden = false;
    };
    document.getElementById('cancel').onclick = function() { form.hidden = true; };
    // Submit form
    form.onsubmit = function(event) {
        event.preventDefault();
        if (!uid) return;
        let data = {
            name: name.value.trim(),
            category: category.value,
            issueDate: issue.value,
            expiryDate: expiry.value,
            notes: notes.value,
            reminder: reminder.checked
        };
        if (!data.name || data.expiryDate <= data.issueDate) return alert('Enter valid name and dates');
        let file = document.getElementById('file').files[0];
        if (file && (file.size > 350 * 1024 || !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type))) return alert('Choose JPG, PNG or PDF up to 350 KB');
        let submit = form.querySelector('button:not([type="button"])');
        submit.disabled = true;
        let id = editId;
        // File handling
        if (file) {
            let reader = new FileReader();
            reader.onload = function() {
                data.fileData = reader.result;
                data.fileName = file.name;
                data.fileType = file.type;
                save(data, id, submit);
            };
            reader.onerror = function() {
                alert('Cannot read file');
                submit.disabled = false;
            };
            reader.readAsDataURL(file);
        } else {
            save(data, id, submit);
        }
    };
    // Insert and update
    async function save(data, id, submit) {
        try {
            if (id === '') {
                await addDoc(collection(db, 'users', uid, 'documents'), data);
            } else {
                let old = records.find(item => item.id === id);
                await updateDoc(doc(db, 'users', uid, 'documents', id), data);
                if (old && data.expiryDate > old.expiryDate) {
                    await addDoc(collection(db, 'users', uid, 'renewalHistory'), {
                        documentName: data.name,
                        previousExpiryDate: old.expiryDate,
                        newExpiryDate: data.expiryDate
                    });
                }
            }
            form.hidden = true;
            alert('Document saved');
        } catch (error) { alert(error.message); } finally {
            submit.disabled = false;
        }
    }
    // Edit document
    function edit(item) {
        document.getElementById('add').click();
        editId = item.id;
        document.getElementById('formTitle').textContent = 'Edit document';
        name.value = item.name;
        category.value = item.category;
        issue.value = item.issueDate;
        expiry.value = item.expiryDate;
        notes.value = item.notes || '';
        reminder.checked = item.reminder !== false;
    }
    // Delete document
    async function remove(item) {
        if (!confirm('Delete document?')) return;
        try {
            await deleteDoc(doc(db, 'users', uid, 'documents', item.id));
        } catch (error) { alert(error.message); }
    }
    // Download file
    function download(item) {
        let a = document.createElement('a');
        a.href = item.fileData;
        a.download = item.fileName;
        a.click();
    }
    // Search and display
    function display() {
        rows.textContent = '';
        let searchText = search.value.toLowerCase();
        for (let item of records) {
            if (!item.name.toLowerCase().includes(searchText)) continue;
            if (filter.value && item.category !== filter.value) continue;
            let tr = row([item.name, item.category, item.issueDate, item.expiryDate, status(item)]);
            let td = document.createElement('td');
            td.appendChild(button('Edit / Renew', () => edit(item)));
            td.appendChild(button('Delete', () => remove(item)));
            if (item.fileData)
                td.appendChild(button('Download', () => download(item)));
            tr.appendChild(td);
            rows.appendChild(tr);
        }
    }
    search.oninput = display;
    filter.onchange = display;
    // Load documents
    protect(function(user) {
        uid = user.uid;
        let params = new URLSearchParams(location.search);
        if (params.has('category'))
            filter.value = params.get('category');
        if (params.has('add'))
            document.getElementById('add').click();
        load(user, function(data) {
            records = data;
            display();
            if (params.has('edit')) {
                let item = records.find(item => item.id === params.get('edit'));
                if (item) edit(item);
                params.delete('edit');
            }
        });
    });
}
// ANGULARJS CATEGORIES
if (page === 'categories.html') {
    let app = angular.module('renewRightApp', []);
    app.controller('CategoryController', function($scope) {
        $scope.categories = ['Identity', 'Travel', 'Vehicle', 'Education', 'Finance', 'Other'];
        $scope.documents = [];
        $scope.select = function(category) { $scope.selected = category; };
        protect(function(user) {
            load(user, function(records) {
                $scope.$applyAsync(function() {
                    $scope.documents = records;
                });
            });
        });
    });
    angular.bootstrap(document.getElementById('app'), ['renewRightApp']);
}
// REMINDERS
if (page === 'reminders.html') {
    let records = [];
    let rows = document.getElementById('rows');
    document.getElementById('permission').onclick = async function() {
        if (!('Notification' in window)) return alert('Notifications not supported');
        try {
            await Notification.requestPermission();
            notify();
        } catch (error) { alert(error.message); }
    };
    // Test notification
    document.getElementById('test').onclick = function() {
        if (preferences.notificationsEnabled === false) return alert('Enable notifications in Settings');
        if ('Notification' in window && Notification.permission === 'granted')
            new Notification('RenewRight', {body: 'Reminder test'});
        else
            alert('Enable notifications first');
    };
    // Expiry notification
    function notify() {
        if (preferences.notificationsEnabled === false) return;
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        for (let item of records) {
            if (item.reminder === false || status(item) === 'Active') continue;
            let key = 'renewright-' + item.id + '-' + new Date().toDateString();
            if (!localStorage.getItem(key)) {
                new Notification('RenewRight', {body: 'A document needs renewal'});
                localStorage.setItem(key, 'yes');
            }
        }
    }
    protect(function(user) {
        document.getElementById('windowDays').textContent = preferences.reminderDays || 30;
        load(user, function(data) {
            records = data;
            rows.textContent = '';
            for (let item of records) {
                if (status(item) === 'Active') continue;
                let tr = row([item.name, item.expiryDate, status(item)]);
                let td = document.createElement('td');
                td.appendChild(button('Manage', () => location.href = 'documents.html?edit=' + encodeURIComponent(item.id)));
                tr.appendChild(td);
                rows.appendChild(tr);
            }
            notify();
        });
    });
    setInterval(notify, 60000);
}
// RENEWAL HISTORY
if (page === 'renewal-history.html') {
    let rows = document.getElementById('rows');
    protect(function(user) {
        onSnapshot(collection(db, 'users', user.uid, 'renewalHistory'), function(snapshot) {
            rows.textContent = '';
            if (snapshot.empty)
                rows.appendChild(row(['No renewals yet', '', '']));
            snapshot.forEach(function(record) {
                let item = record.data();
                rows.appendChild(row([item.documentName, item.previousExpiryDate, item.newExpiryDate]));
            });
        }, function(error) {
            alert(error.message);
        });
    });
}