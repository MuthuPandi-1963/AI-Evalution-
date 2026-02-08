from difflib import SequenceMatcher


def accuracy(expected, predicted):
    score = SequenceMatcher(None, expected, predicted).ratio() * 100
    return f"Model accuracy: {score:.2f}%"
