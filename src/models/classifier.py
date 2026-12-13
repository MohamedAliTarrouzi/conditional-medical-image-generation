import torch.nn as nn

class BaselineCNN(nn.Module):
    def __init__(self, num_classes=7):
        super().__init__()

        layers = []
        in_channels = 3

        for out_channels in [32, 64, 128, 256]:
            layers.extend([
                nn.Conv2d(
                    in_channels, out_channels,
                    kernel_size=3, padding=1
                ),
                nn.BatchNorm2d(out_channels),
                nn.ReLU(inplace=True),
                nn.MaxPool2d(2)
            ])
            in_channels = out_channels

        self.features = nn.Sequential(*layers)

        self.classifier = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Dropout(0.3),
            nn.Linear(256, num_classes)
        )

    def forward(self, x):
        x = self.features(x)
        return self.classifier(x)


model = BaselineCNN(NUM_CLASSES).to(device)

criterion = nn.CrossEntropyLoss()

optimizer = torch.optim.Adam(
    model.parameters(), lr=LEARNING_RATE
)

print(model)
print("Parameters:", sum(p.numel() for p in model.parameters()))