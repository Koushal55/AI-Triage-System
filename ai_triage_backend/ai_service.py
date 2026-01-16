# ai_service.py
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline
import numpy as np

# IMPROVED TRAINING DATA
training_data = [
    # High Priority (Critical/System)
    ("System is down", "High"),
    ("Server crashed", "High"),
    ("Database connection failed", "High"),
    ("Payment gateway not working", "High"),
    ("API returning 500 error", "High"),
    ("Security breach detected", "High"),
    ("Customer data leak", "High"),
    ("Website is offline", "High"),
    ("Cannot login to admin panel", "High"),
    ("Fire in the server room", "CRITICAL"),
    
    # Medium Priority (Functional bugs)
    ("Button not working", "Medium"),
    ("Page loads slowly", "Medium"),
    ("Image not loading", "Medium"),
    ("Typo in the header", "Medium"),
    ("Search result is wrong", "Medium"),
    ("Report generation failed", "Medium"),
    
    # Low Priority (Requests/Questions)
    ("I need to change password", "Low"),
    ("Can you add dark mode?", "Low"),
    ("Where is the settings page?", "Low"),
    ("Feature request: new dashboard", "Low"),
    ("How do I update profile?", "Low"),
    ("Color scheme looks bad", "Low")
]

X_train = [text for text, label in training_data]
y_train = [label for text, label in training_data]

model = make_pipeline(CountVectorizer(), MultinomialNB())
model.fit(X_train, y_train)

def determine_priority(text: str):
    prediction = model.predict([text])[0]
    probabilities = model.predict_proba([text])[0]
    confidence = np.max(probabilities) 
    
    return {
        "priority": prediction,
        "confidence": float(confidence)
    }